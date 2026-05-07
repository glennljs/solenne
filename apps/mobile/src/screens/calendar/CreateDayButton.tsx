import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";

import { solenneColors, solenneRadii } from "@/design/tokens";

import { formatLongDay } from "./calendarUtils";

type CreateDayButtonProps = {
	date: Date;
	onCreate: (date: Date) => void;
};

export const CreateDayButton = ({ date, onCreate }: CreateDayButtonProps) => (
	<Pressable
		accessibilityRole="button"
		accessibilityLabel={`Create item on ${formatLongDay(date)}`}
		onPress={() => onCreate(date)}
		style={({ pressed }) => [
			styles.createButton,
			pressed ? styles.createButtonPressed : null
		]}
	>
		<Feather name="plus" size={14} color={solenneColors.surface} />
	</Pressable>
);

const styles = StyleSheet.create({
	createButton: {
		alignItems: "center",
		backgroundColor: solenneColors.sage,
		borderRadius: solenneRadii.full,
		height: 32,
		justifyContent: "center",
		width: 32
	},
	createButtonPressed: {
		backgroundColor: solenneColors.sageDark
	}
});
