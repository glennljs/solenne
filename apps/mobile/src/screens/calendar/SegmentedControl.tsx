import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

import type { ViewMode } from "./calendarUtils";

type SegmentedControlProps = {
	value: ViewMode;
	onChange: (next: ViewMode) => void;
};

export const SegmentedControl = ({ value, onChange }: SegmentedControlProps) => (
	<View style={styles.track}>
		{(["month", "week", "day"] as const).map((option) => {
			const isActive = option === value;
			return (
				<Pressable
					key={option}
					accessibilityRole="button"
					accessibilityState={{ selected: isActive }}
					onPress={() => onChange(option)}
					style={[styles.segment, isActive ? styles.segmentActive : null]}
				>
					<Text style={[styles.label, isActive ? styles.labelActive : null]}>
						{option === "month" ? "Month" : option === "week" ? "Week" : "Day"}
					</Text>
				</Pressable>
			);
		})}
	</View>
);

const styles = StyleSheet.create({
	track: {
		backgroundColor: solenneColors.oatLight,
		borderRadius: solenneRadii.lg,
		flexDirection: "row",
		padding: 3
	},
	segment: {
		alignItems: "center",
		borderRadius: solenneRadii.md,
		flex: 1,
		justifyContent: "center",
		paddingVertical: solenneSpacing[2]
	},
	segmentActive: {
		backgroundColor: solenneColors.surface,
		shadowColor: solenneColors.espresso,
		shadowOffset: { width: 0, height: 1 },
		shadowOpacity: 0.05,
		shadowRadius: 2,
		elevation: 1
	},
	label: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 13,
		lineHeight: 18
	},
	labelActive: {
		color: solenneColors.espresso
	}
});
