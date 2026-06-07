import { useMemo } from "react";
import { Linking } from "react-native";
import {
	EnrichedMarkdownText,
	type MarkdownStyle,
} from "react-native-enriched-markdown";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

type Tone = "user" | "assistant";

type AskMarkdownMessageProps = {
	markdown: string;
	tone: Tone;
};

// Assistant/user message rendering. Backed by Software Mansion's
// react-native-enriched-markdown — a native (Fabric) GFM renderer — styled to
// the Solenne tokens. `flavor="github"` enables tables, task lists, and
// strikethrough. Messages arrive complete from the reactive query (not token
// streamed), so streamingAnimation stays off. The styles are split by tone so
// text reads correctly on both the oat (assistant) and sage (user) bubbles.
const buildMarkdownStyle = (tone: Tone): MarkdownStyle => {
	const isUser = tone === "user";
	const text = isUser ? solenneColors.surface : solenneColors.espresso;
	const muted = isUser ? solenneColors.surface : solenneColors.espresso75;
	const rule = isUser ? "rgba(255,255,255,0.30)" : solenneColors.oat;
	const codeBg = isUser ? "rgba(255,255,255,0.15)" : solenneColors.oat;
	const link = isUser ? solenneColors.surface : solenneColors.sageDark;

	const heading = (fontSize: number, lineHeight: number) => ({
		color: text,
		fontFamily: fontFamilies.bodyBold,
		fontWeight: "normal" as const,
		fontSize,
		lineHeight,
		marginTop: 8,
		marginBottom: 4,
	});

	return {
		paragraph: {
			color: text,
			fontFamily: fontFamilies.bodyRegular,
			fontSize: 15,
			lineHeight: 22,
			marginTop: 0,
			marginBottom: 8,
		},
		h1: heading(20, 26),
		h2: heading(18, 24),
		h3: heading(16, 22),
		h4: heading(15, 21),
		h5: heading(15, 21),
		h6: heading(15, 21),
		strong: {
			fontFamily: fontFamilies.bodyBold,
			fontWeight: "normal",
			color: text,
		},
		em: { color: text },
		strikethrough: { color: text },
		link: { color: link, underline: true },
		code: {
			fontFamily: fontFamilies.monoRegular,
			fontSize: 13,
			color: text,
			backgroundColor: codeBg,
		},
		codeBlock: {
			fontFamily: fontFamilies.monoRegular,
			fontSize: 13,
			color: text,
			backgroundColor: codeBg,
			borderRadius: 8,
			padding: 10,
			marginTop: 4,
			marginBottom: 8,
		},
		blockquote: {
			color: muted,
			borderColor: rule,
			borderWidth: 2,
			gapWidth: 12,
			marginTop: 4,
			marginBottom: 8,
		},
		list: {
			color: text,
			fontFamily: fontFamilies.bodyRegular,
			fontSize: 15,
			lineHeight: 22,
			markerColor: muted,
			bulletColor: muted,
			gapWidth: 8,
			marginBottom: 8,
		},
		thematicBreak: {
			color: rule,
			height: 1,
			marginTop: 8,
			marginBottom: 8,
		},
		table: {
			color: text,
			fontFamily: fontFamilies.bodyRegular,
			fontSize: 14,
			headerFontFamily: fontFamilies.bodyBold,
			headerBackgroundColor: isUser
				? "rgba(255,255,255,0.15)"
				: solenneColors.oat,
			headerTextColor: text,
			borderColor: rule,
			borderWidth: 1,
			borderRadius: 8,
			cellPaddingHorizontal: 8,
			cellPaddingVertical: 6,
			marginTop: 4,
			marginBottom: 8,
		},
		taskList: {
			checkedColor: link,
			checkmarkColor: isUser ? solenneColors.sage : solenneColors.surface,
			borderColor: muted,
			checkedTextColor: muted,
			checkedStrikethrough: true,
		},
	};
};

export const AskMarkdownMessage = ({
	markdown,
	tone,
}: AskMarkdownMessageProps) => {
	const markdownStyle = useMemo(() => buildMarkdownStyle(tone), [tone]);
	const selectionColor =
		tone === "user" ? "rgba(255,255,255,0.30)" : solenneColors.sageLight;

	return (
		<EnrichedMarkdownText
			markdown={markdown}
			markdownStyle={markdownStyle}
			flavor="github"
			// Disable LaTeX math: we don't ship the optional math native deps, and
			// leaving it on would parse dollar amounts ("$5 to $10") as math.
			md4cFlags={{ latexMath: false }}
			allowTrailingMargin={false}
			selectionColor={selectionColor}
			onLinkPress={({ url }) => {
				void Linking.openURL(url).catch(() => {});
			}}
		/>
	);
};
