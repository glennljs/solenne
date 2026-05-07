import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

import {
	calendarLegendItemTypes,
	getTypeDotColor,
	getTypeLabel
} from "./calendarUtils";

export const CalendarLegend = () => (
	<View accessibilityLabel="Calendar item types" style={styles.legend}>
		{calendarLegendItemTypes.map((itemType) => (
			<View key={itemType} style={styles.legendItem}>
				<View style={[styles.legendDot, { backgroundColor: getTypeDotColor(itemType) }]} />
				<Text style={styles.legendText}>{getTypeLabel(itemType)}</Text>
			</View>
		))}
	</View>
);

const styles = StyleSheet.create({
	legend: {
		alignItems: "center",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[1]
	},
	legendItem: {
		alignItems: "center",
		flexDirection: "row",
		gap: 6
	},
	legendDot: {
		borderRadius: solenneRadii.full,
		height: 9,
		width: 9
	},
	legendText: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16
	}
});
