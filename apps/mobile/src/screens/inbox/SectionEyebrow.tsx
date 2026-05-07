import { Feather } from "@expo/vector-icons";
import { type ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

type FeatherIconName = ComponentProps<typeof Feather>["name"];
export type SectionTone = "alert" | "neutral" | "muted";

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
		<View style={styles.row}>
			<Feather name={icon} size={13} color={palette.icon} />
			<Text style={[styles.title, { color: palette.title }]}>{title}</Text>
			<View style={[styles.countPill, { backgroundColor: palette.countBg }]}>
				<Text style={[styles.countText, { color: palette.countText }]}>{count}</Text>
			</View>
		</View>
	);
};

const styles = StyleSheet.create({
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
