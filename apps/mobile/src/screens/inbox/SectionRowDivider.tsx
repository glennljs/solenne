import { StyleSheet, View } from "react-native";

import { solenneColors, solenneSpacing } from "@/design/tokens";

export const SectionRowDivider = () => <View style={styles.rowDivider} />;

const styles = StyleSheet.create({
	rowDivider: {
		backgroundColor: solenneColors.oat,
		height: StyleSheet.hairlineWidth,
		marginHorizontal: solenneSpacing[3]
	}
});
