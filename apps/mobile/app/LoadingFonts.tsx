import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

export const LoadingFonts = () => (
	<View style={styles.centeredContent}>
		<Text style={styles.eyebrow}>Solenne mobile</Text>
		<Text style={styles.title}>Loading Solenne typography.</Text>
		<Text style={styles.body}>
			Preparing Fraunces, DM Sans, and IBM Plex Mono.
		</Text>
	</View>
);

const styles = StyleSheet.create({
	centeredContent: {
		flex: 1,
		justifyContent: "center",
		paddingHorizontal: 28
	},
	eyebrow: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 12,
		letterSpacing: 1.6,
		marginBottom: 14,
		textTransform: "uppercase"
	},
	title: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 32,
		letterSpacing: -0.4,
		lineHeight: 38,
		marginBottom: 16
	},
	body: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 16,
		lineHeight: 24,
		maxWidth: 360
	}
});
