import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii } from "@/design/tokens";

export type EmailStatusChipTone = "pending" | "added" | "dismissed";

type EmailStatusChipProps = {
	tone: EmailStatusChipTone;
	label: string;
};

export const EmailStatusChip = ({ tone, label }: EmailStatusChipProps) => {
	const palette = chipPalette[tone];
	return (
		<View style={[styles.chip, { backgroundColor: palette.background }]}>
			<Text style={[styles.chipText, { color: palette.text }]}>{label}</Text>
		</View>
	);
};

const chipPalette: Record<EmailStatusChipTone, { background: string; text: string }> = {
	pending: {
		background: mixColor(solenneColors.typePayment, 0.16),
		text: solenneColors.typePayment
	},
	added: {
		background: solenneColors.sageLight,
		text: solenneColors.sageDark
	},
	dismissed: {
		background: solenneColors.oatLight,
		text: solenneColors.espresso50
	}
};

const styles = StyleSheet.create({
	chip: {
		borderRadius: solenneRadii.full,
		paddingHorizontal: 10,
		paddingVertical: 3
	},
	chipText: {
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	}
});
