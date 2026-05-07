import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";

export const RefreshStatus = () => (
	<View style={styles.refreshStatus}>
		<ActivityIndicator color={solenneColors.sageDark} size="small" />
		<Text style={styles.refreshText}>Updating calendar</Text>
	</View>
);

const styles = StyleSheet.create({
	refreshStatus: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[1]
	},
	refreshText: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	}
});
