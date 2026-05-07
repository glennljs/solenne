import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

import { formatLongDay } from "./calendarUtils";

type EmptyDayStateProps = {
	date: Date;
	onCreate: (date: Date) => void;
};

export const EmptyDayState = ({ date, onCreate }: EmptyDayStateProps) => (
	<Pressable
		accessibilityRole="button"
		accessibilityLabel={`Create item on ${formatLongDay(date)}`}
		onPress={() => onCreate(date)}
		style={({ pressed }) => [styles.empty, pressed ? styles.emptyPressed : null]}
	>
		<Feather
			name="sun"
			size={16}
			color={solenneColors.espresso50}
			style={styles.emptyIcon}
		/>
		<Text style={styles.emptyText}>Nothing scheduled. Tap to plan something.</Text>
	</Pressable>
);

const styles = StyleSheet.create({
	empty: {
		alignItems: "center",
		alignSelf: "flex-start",
		borderRadius: solenneRadii.md,
		flexDirection: "row",
		gap: solenneSpacing[2],
		marginTop: solenneSpacing[3],
		paddingVertical: solenneSpacing[1]
	},
	emptyPressed: {
		backgroundColor: solenneColors.surfaceHover
	},
	emptyIcon: {
		marginTop: 1
	},
	emptyText: {
		color: solenneColors.espresso50,
		flexShrink: 1,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18,
		minWidth: 0
	}
});
