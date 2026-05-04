import { Feather } from "@expo/vector-icons";
import { Children, Fragment, type ComponentProps, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import type { DemoCandidate } from "@/demo/demoData";

import { CandidateRow } from "./InboxRows";

type FeatherIconName = ComponentProps<typeof Feather>["name"];
type SectionTone = "alert" | "neutral" | "muted";

const sectionTonePalette: Record<
	SectionTone,
	{ icon: string; title: string; countBg: string; countText: string }
> = {
	alert: {
		icon: solenneColors.typeDeadline,
		title: solenneColors.espresso,
		countBg: mixColor(solenneColors.typeDeadline, 0.14),
		countText: solenneColors.typeDeadline
	},
	neutral: {
		icon: solenneColors.espresso50,
		title: solenneColors.espresso,
		countBg: solenneColors.oatLight,
		countText: solenneColors.espresso75
	},
	muted: {
		icon: solenneColors.espresso50,
		title: solenneColors.espresso75,
		countBg: solenneColors.oat,
		countText: solenneColors.espresso50
	}
};

type SectionEyebrowProps = {
	title: string;
	count: number;
	tone: SectionTone;
	icon: FeatherIconName;
};

export const SectionEyebrow = ({ title, count, tone, icon }: SectionEyebrowProps) => {
	const palette = sectionTonePalette[tone];
	return (
		<View style={eyebrowStyles.row}>
			<Feather name={icon} size={13} color={palette.icon} />
			<Text style={[eyebrowStyles.title, { color: palette.title }]}>{title}</Text>
			<View style={[eyebrowStyles.countPill, { backgroundColor: palette.countBg }]}>
				<Text style={[eyebrowStyles.countText, { color: palette.countText }]}>{count}</Text>
			</View>
		</View>
	);
};

type InboxSectionProps = {
	title: string;
	count: number;
	tone: SectionTone;
	icon: FeatherIconName;
	emptyMessage: string;
	children: ReactNode;
};

export const InboxSection = ({
	title,
	count,
	tone,
	icon,
	emptyMessage,
	children
}: InboxSectionProps) => {
	const items = Children.toArray(children);
	const hasItems = items.length > 0;

	return (
		<View>
			<SectionEyebrow title={title} count={count} tone={tone} icon={icon} />
			{hasItems ? (
				<Card padding="none" style={cardStyles.listCard}>
					{items.map((child, index) => (
						<Fragment key={index}>
							{index > 0 ? <View style={cardStyles.rowDivider} /> : null}
							{child}
						</Fragment>
					))}
				</Card>
			) : (
				<View style={cardStyles.emptyState}>
					<Text style={cardStyles.emptyText}>{emptyMessage}</Text>
				</View>
			)}
		</View>
	);
};

type CandidateSectionProps = {
	candidates: DemoCandidate[];
};

export const CandidateSection = ({ candidates }: CandidateSectionProps) => (
	<View testID="tour-candidate-queue">
		<SectionEyebrow title="Review queue" count={candidates.length} tone="neutral" icon="inbox" />
		<Card padding="none" style={cardStyles.listCard}>
			{candidates.map((candidate, index) => (
				<Fragment key={candidate._id}>
					{index > 0 ? <View style={cardStyles.rowDivider} /> : null}
					<CandidateRow candidate={candidate} />
				</Fragment>
			))}
		</Card>
	</View>
);

type ForwardingHintProps = {
	address: string;
};

export const ForwardingHint = ({ address }: ForwardingHintProps) => (
	<View style={forwardingStyles.card}>
		<View style={forwardingStyles.left}>
			<Text style={forwardingStyles.eyebrow}>Forward emails to</Text>
			<Text style={forwardingStyles.address} numberOfLines={1} ellipsizeMode="middle">
				{address}
			</Text>
		</View>
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={`Copy forwarding address ${address}`}
			style={forwardingStyles.copyButton}
		>
			<Feather name="copy" size={14} color={solenneColors.sageDark} />
			<Text style={forwardingStyles.copyText}>Copy</Text>
		</Pressable>
	</View>
);

type FirstCandidateBannerProps = {
	firstName: string;
};

export const FirstCandidateBanner = ({ firstName }: FirstCandidateBannerProps) => (
	<View style={bannerStyles.banner}>
		<Feather name="mail" size={16} color={solenneColors.sageDark} />
		<View style={bannerStyles.copy}>
			<Text style={bannerStyles.title}>First review is ready</Text>
			<Text style={bannerStyles.body}>
				Approve the school form to keep {firstName}'s week current.
			</Text>
		</View>
	</View>
);

const cardStyles = StyleSheet.create({
	listCard: {
		overflow: "hidden",
		paddingVertical: solenneSpacing[1]
	},
	rowDivider: {
		backgroundColor: solenneColors.oat,
		height: StyleSheet.hairlineWidth,
		marginHorizontal: solenneSpacing[3]
	},
	emptyState: {
		borderColor: mixColor(solenneColors.stone, 0.5),
		borderRadius: solenneRadii.lg,
		borderStyle: "dashed",
		borderWidth: 1,
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[3]
	},
	emptyText: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	}
});

const eyebrowStyles = StyleSheet.create({
	row: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingBottom: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[1]
	},
	title: {
		flex: 1,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 12,
		letterSpacing: 1.2,
		textTransform: "uppercase"
	},
	countPill: {
		borderRadius: solenneRadii.full,
		paddingHorizontal: 8,
		paddingVertical: 2
	},
	countText: {
		fontFamily: fontFamilies.bodyBold,
		fontSize: 11,
		lineHeight: 14
	}
});

const forwardingStyles = StyleSheet.create({
	card: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[2]
	},
	left: {
		flex: 1,
		flexShrink: 1,
		gap: 1
	},
	eyebrow: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 10,
		letterSpacing: 0.8,
		textTransform: "uppercase"
	},
	address: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 12,
		lineHeight: 16
	},
	copyButton: {
		alignItems: "center",
		backgroundColor: mixColor(solenneColors.sage, 0.12),
		borderRadius: solenneRadii.full,
		flexDirection: "row",
		flexShrink: 0,
		gap: 4,
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: 6
	},
	copyText: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	}
});

const bannerStyles = StyleSheet.create({
	banner: {
		alignItems: "flex-start",
		backgroundColor: mixColor(solenneColors.sage, 0.1),
		borderColor: mixColor(solenneColors.sage, 0.22),
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		flexDirection: "row",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[3]
	},
	copy: {
		flex: 1,
		gap: 2
	},
	title: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 14,
		lineHeight: 20
	},
	body: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	}
});
