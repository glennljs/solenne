import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

export const LoadingCalendar = () => (
	<View style={styles.loadingCard}>
		<ActivityIndicator color={solenneColors.sageDark} />
		<Text style={styles.loadingText}>Loading calendar</Text>
	</View>
);

const styles = StyleSheet.create({
	loadingCard: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: StyleSheet.hairlineWidth,
		gap: solenneSpacing[3],
		justifyContent: "center",
		minHeight: 220
	},
	loadingText: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 14,
		lineHeight: 20
	}
});
