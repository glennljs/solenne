import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

type MissingConfigProps = {
	missingKeys: string[];
};

export const MissingConfig = ({ missingKeys }: MissingConfigProps) => (
	<View accessibilityRole="alert" style={styles.centeredContent}>
		<Text style={styles.eyebrow}>Configuration required</Text>
		<Text style={styles.title}>Solenne cannot start yet.</Text>
		<Text style={styles.body}>
			Add {missingKeys.join(", ")} to the mobile environment and restart Expo.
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
