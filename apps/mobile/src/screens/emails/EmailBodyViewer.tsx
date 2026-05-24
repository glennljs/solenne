import { Feather } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { useMemo, useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import RenderHTML, { defaultSystemFonts } from "react-native-render-html";
import { fontFamilies } from "@/design/fonts";
import { Button, Card } from "@/design/primitives";
import { mixColor, solenneColors, solenneSpacing } from "@/design/tokens";

type EmailBodyViewerProps = {
	normalizedHtml?: string;
	normalizedText?: string;
	highlight?: string;
};

const FORBIDDEN_TAGS = [
	"script",
	"style",
	"iframe",
	"object",
	"embed",
	"link",
	"meta",
];

const escapeRegExp = (value: string) =>
	value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const sanitizeHtml = (html: string) => {
	let safeHtml = html;
	for (const tag of FORBIDDEN_TAGS) {
		const pairedTagPattern = new RegExp(
			`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`,
			"gi",
		);
		const singleTagPattern = new RegExp(`<${tag}\\b[^>]*\\/?>`, "gi");
		safeHtml = safeHtml
			.replace(pairedTagPattern, "")
			.replace(singleTagPattern, "");
	}

	return safeHtml
		.replace(/\s+on[a-z]+\s*=\s*"[^"]*"/gi, "")
		.replace(/\s+on[a-z]+\s*=\s*'[^']*'/gi, "")
		.replace(/\s+on[a-z]+\s*=\s*[^\s>]+/gi, "")
		.replace(/\s+(href|src)\s*=\s*"javascript:[^"]*"/gi, "")
		.replace(/\s+(href|src)\s*=\s*'javascript:[^']*'/gi, "")
		.replace(/\s+(href|src)\s*=\s*javascript:[^\s>]+/gi, "");
};

const addHtmlHighlight = (html: string, highlight: string | undefined) => {
	const trimmed = highlight?.trim();
	if (!trimmed) return html;

	const parts = html.split(/(<[^>]+>)/g);
	const needle = escapeRegExp(trimmed);
	const pattern = new RegExp(needle);
	let didHighlight = false;

	return parts
		.map((part) => {
			if (didHighlight || part.startsWith("<")) return part;
			const index = part.search(pattern);
			if (index === -1) return part;
			didHighlight = true;
			return `${part.slice(0, index)}<mark>${part.slice(
				index,
				index + trimmed.length,
			)}</mark>${part.slice(index + trimmed.length)}`;
		})
		.join("");
};

const isOpenableUrl = (href: string) => {
	const lower = href.trim().toLowerCase();
	return (
		lower.startsWith("https://") ||
		lower.startsWith("http://") ||
		lower.startsWith("mailto:")
	);
};

const BASE_STYLE = {
	color: solenneColors.espresso75,
	fontFamily: fontFamilies.bodyRegular,
	fontSize: 15,
	lineHeight: 24,
} as const;

const RENDERERS_PROPS = {
	a: {
		onPress: (_event: unknown, href: string) => {
			if (!isOpenableUrl(href)) return;
			void Linking.openURL(href);
		},
	},
	img: {
		enableExperimentalPercentWidth: true,
	},
} as const;

const SYSTEM_FONTS = [
	...defaultSystemFonts,
	fontFamilies.bodyRegular,
	fontFamilies.bodyMedium,
	fontFamilies.monoRegular,
];

const TAGS_STYLES = {
	a: {
		color: solenneColors.sageDark,
		textDecorationLine: "underline",
	},
	blockquote: {
		borderLeftColor: solenneColors.oat,
		borderLeftWidth: 3,
		color: solenneColors.espresso50,
		marginBottom: 8,
		marginTop: 8,
		paddingLeft: 12,
	},
	mark: {
		backgroundColor: "rgb(255, 235, 130)",
		borderRadius: 2,
		color: solenneColors.espresso,
	},
	p: {
		marginBottom: 8,
		marginTop: 0,
	},
	pre: {
		fontFamily: fontFamilies.monoRegular,
		fontSize: 13,
		lineHeight: 20,
	},
} as const;

const IGNORED_TAGS_WITH_IMAGES = FORBIDDEN_TAGS;
const IGNORED_TAGS_NO_IMAGES = [...FORBIDDEN_TAGS, "img"];

const HighlightedText = ({
	text,
	highlight,
}: {
	text: string;
	highlight?: string;
}) => {
	const trimmed = highlight?.trim();
	if (!trimmed) {
		return (
			<Text
				style={[{ fontFamily: fontFamilies.bodyRegular }]}
				className="text-espresso-75 text-[15px] leading-[24px]"
			>
				{text}
			</Text>
		);
	}

	const index = text.indexOf(trimmed);
	if (index === -1) {
		return (
			<Text
				style={[{ fontFamily: fontFamilies.bodyRegular }]}
				className="text-espresso-75 text-[15px] leading-[24px]"
			>
				{text}
			</Text>
		);
	}

	return (
		<Text
			style={[{ fontFamily: fontFamilies.bodyRegular }]}
			className="text-espresso-75 text-[15px] leading-[24px]"
		>
			{text.slice(0, index)}
			<Text
				style={{
					backgroundColor: "rgb(255, 235, 130)",
					borderRadius: 2,
					color: solenneColors.espresso,
				}}
			>
				{text.slice(index, index + trimmed.length)}
			</Text>
			{text.slice(index + trimmed.length)}
		</Text>
	);
};

export const EmailBodyViewer = ({
	normalizedHtml,
	normalizedText,
	highlight,
}: EmailBodyViewerProps) => {
	const { width } = useWindowDimensions();
	const [showImages, setShowImages] = useState(false);
	const hasHtml = Boolean(normalizedHtml?.trim());
	const hasImages = Boolean(normalizedHtml && /<img\b/i.test(normalizedHtml));
	const contentWidth = Math.max(width - solenneSpacing[6] * 2, 280);

	const html = useMemo(() => {
		if (!normalizedHtml) return "";
		return addHtmlHighlight(sanitizeHtml(normalizedHtml), highlight);
	}, [normalizedHtml, highlight]);

	const source = useMemo(() => ({ html }), [html]);

	if (!hasHtml) {
		return (
			<Card padding="lg" style={{ gap: solenneSpacing[3] }}>
				<HighlightedText text={normalizedText ?? ""} highlight={highlight} />
			</Card>
		);
	}

	return (
		<View className="gap-3">
			{hasImages ? (
				<View
					className="items-center rounded-lg border flex-row justify-between gap-3 px-3 py-2"
					style={{
						backgroundColor: mixColor(solenneColors.oat, 0.4),
						borderColor: solenneColors.oat,
					}}
				>
					<View className="flex-1 shrink">
						<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
							{showImages
								? "Images are visible in this email."
								: "Images are hidden to protect your privacy."}
						</Text>
					</View>
					<Button
						size="sm"
						variant="outline"
						leadingIcon={
							<Feather
								name={showImages ? "eye-off" : "eye"}
								size={13}
								color={solenneColors.espresso75}
							/>
						}
						onPress={() => setShowImages((current) => !current)}
					>
						{showImages ? "Hide" : "Show"}
					</Button>
				</View>
			) : null}

			<Card padding="lg" style={{ gap: solenneSpacing[3] }}>
				<RenderHTML
					baseStyle={BASE_STYLE}
					contentWidth={contentWidth}
					ignoredDomTags={
						showImages ? IGNORED_TAGS_WITH_IMAGES : IGNORED_TAGS_NO_IMAGES
					}
					renderersProps={RENDERERS_PROPS}
					source={source}
					systemFonts={SYSTEM_FONTS}
					tagsStyles={TAGS_STYLES}
				/>
			</Card>
		</View>
	);
};
