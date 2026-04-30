import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors } from "@/design/tokens";

type StatusPillProps = {
	children: ReactNode;
	tone?: "neutral" | "success" | "warning" | "danger";
};

export const StatusPill = ({ children, tone = "neutral" }: StatusPillProps) => (
	<View style={[styles.pill, tones[tone].container]}>
		<View style={[styles.dot, tones[tone].dot]} />
		<Text style={[styles.text, tones[tone].text]}>{children}</Text>
	</View>
);

const styles = StyleSheet.create({
	pill: {
		alignItems: "center",
		alignSelf: "flex-start",
		borderRadius: 999,
		flexDirection: "row",
		gap: 6,
		paddingHorizontal: 10,
		paddingVertical: 4
	},
	dot: {
		borderRadius: 999,
		height: 6,
		width: 6
	},
	text: {
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	}
});

const tones = {
	neutral: {
		container: { backgroundColor: solenneColors.oatLight },
		dot: { backgroundColor: solenneColors.espresso50 },
		text: { color: solenneColors.espresso50 }
	},
	success: {
		container: { backgroundColor: solenneColors.sageLight },
		dot: { backgroundColor: solenneColors.sage },
		text: { color: solenneColors.sageDark }
	},
	warning: {
		container: { backgroundColor: mixColor(solenneColors.typePayment, 0.12) },
		dot: { backgroundColor: solenneColors.typePayment },
		text: { color: solenneColors.typePayment }
	},
	danger: {
		container: { backgroundColor: mixColor(solenneColors.typeDeadline, 0.12) },
		dot: { backgroundColor: solenneColors.typeDeadline },
		text: { color: solenneColors.typeDeadline }
	}
} as const;
