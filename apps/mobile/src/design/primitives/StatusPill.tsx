import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { solenneColors, solenneFonts } from "@/design/tokens";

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
		paddingVertical: 5
	},
	dot: {
		borderRadius: 999,
		height: 7,
		width: 7
	},
	text: {
		fontFamily: solenneFonts.body,
		fontSize: 12,
		fontWeight: "700",
		lineHeight: 16
	}
});

const tones = {
	neutral: {
		container: { backgroundColor: solenneColors.oatLight },
		dot: { backgroundColor: solenneColors.espresso50 },
		text: { color: solenneColors.espresso75 }
	},
	success: {
		container: { backgroundColor: solenneColors.sageLight },
		dot: { backgroundColor: solenneColors.sage },
		text: { color: solenneColors.sageDark }
	},
	warning: {
		container: { backgroundColor: "#f4ead2" },
		dot: { backgroundColor: solenneColors.typePayment },
		text: { color: solenneColors.typePayment }
	},
	danger: {
		container: { backgroundColor: "#f5e2df" },
		dot: { backgroundColor: solenneColors.typeDeadline },
		text: { color: solenneColors.typeDeadline }
	}
} as const;
