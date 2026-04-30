import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors } from "@/design/tokens";

type BadgeTone = "neutral" | "success" | "warning" | "danger";

type BadgeProps = {
	children: ReactNode;
	tone?: BadgeTone;
};

export const Badge = ({ children, tone = "neutral" }: BadgeProps) => (
	<View style={[styles.badge, badgeTones[tone].container]}>
		<Text style={[styles.text, badgeTones[tone].text]}>{children}</Text>
	</View>
);

const styles = StyleSheet.create({
	badge: {
		alignSelf: "flex-start",
		borderRadius: 999,
		paddingHorizontal: 10,
		paddingVertical: 4
	},
	text: {
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	}
});

const badgeTones = {
	neutral: {
		container: { backgroundColor: solenneColors.oatLight },
		text: { color: solenneColors.espresso50 }
	},
	success: {
		container: { backgroundColor: solenneColors.sageLight },
		text: { color: solenneColors.sageDark }
	},
	warning: {
		container: { backgroundColor: mixColor(solenneColors.typePayment, 0.12) },
		text: { color: solenneColors.typePayment }
	},
	danger: {
		container: { backgroundColor: mixColor(solenneColors.typeDeadline, 0.12) },
		text: { color: solenneColors.typeDeadline }
	}
} as const;
