import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { solenneColors, solenneFonts, solenneRadii } from "@/design/tokens";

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
		borderRadius: solenneRadii.sm,
		borderWidth: 1,
		paddingHorizontal: 8,
		paddingVertical: 4
	},
	text: {
		fontFamily: solenneFonts.body,
		fontSize: 12,
		fontWeight: "700",
		lineHeight: 16
	}
});

const badgeTones = {
	neutral: {
		container: {
			backgroundColor: solenneColors.oatLight,
			borderColor: solenneColors.oat
		},
		text: { color: solenneColors.espresso75 }
	},
	success: {
		container: {
			backgroundColor: solenneColors.sageLight,
			borderColor: solenneColors.sageLight
		},
		text: { color: solenneColors.sageDark }
	},
	warning: {
		container: {
			backgroundColor: "#f4ead2",
			borderColor: "#ead8ad"
		},
		text: { color: solenneColors.typePayment }
	},
	danger: {
		container: {
			backgroundColor: "#f5e2df",
			borderColor: "#ebc7c1"
		},
		text: { color: solenneColors.typeDeadline }
	}
} as const;
