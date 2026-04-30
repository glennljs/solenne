import { StyleSheet } from "react-native";

import { solenneColors, solenneFonts } from "@/design/tokens";

export const typography = StyleSheet.create({
	eyebrow: {
		color: solenneColors.sageDark,
		fontFamily: solenneFonts.mono,
		fontSize: 12,
		fontWeight: "500",
		letterSpacing: 0,
		textTransform: "uppercase"
	},
	title: {
		color: solenneColors.espresso,
		fontFamily: solenneFonts.display,
		fontSize: 32,
		fontWeight: "700",
		lineHeight: 38
	},
	sectionTitle: {
		color: solenneColors.espresso,
		fontFamily: solenneFonts.body,
		fontSize: 16,
		fontWeight: "700",
		lineHeight: 22
	},
	body: {
		color: solenneColors.espresso75,
		fontFamily: solenneFonts.body,
		fontSize: 16,
		lineHeight: 24
	},
	meta: {
		color: solenneColors.espresso50,
		fontFamily: solenneFonts.body,
		fontSize: 13,
		lineHeight: 18
	}
});
