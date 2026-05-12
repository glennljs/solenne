import { StyleSheet } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

export const typography = StyleSheet.create({
	eyebrow: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 11,
		letterSpacing: 1.6,
		textTransform: "uppercase",
	},
	title: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 30,
		letterSpacing: -0.4,
		lineHeight: 36,
	},
	sectionTitle: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 14,
		letterSpacing: 0.1,
		lineHeight: 20,
	},
	body: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 15,
		lineHeight: 22,
	},
	meta: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18,
	},
});
