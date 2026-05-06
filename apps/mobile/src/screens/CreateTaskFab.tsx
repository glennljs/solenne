import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";

import {
	solenneColors,
	solenneRadii,
	solenneShadows,
	solenneSpacing
} from "@/design/tokens";
import type { CreateTaskSheetSource } from "@/screens/CreateTaskSheet";
import { useCreateTaskSheet } from "@/screens/CreateTaskSheetProvider";

const nativeTabBarClearance = 104;

type CreateTaskFabProps = {
	source?: CreateTaskSheetSource;
};

export const CreateTaskFab = ({ source = "inbox" }: CreateTaskFabProps) => {
	const [isPressed, setIsPressed] = useState(false);
	const { openCreateTaskSheet } = useCreateTaskSheet();

	return (
		<Pressable
			accessibilityLabel="Create a task"
			accessibilityRole="button"
			style={[
				styles.fab,
				solenneShadows.md,
				isPressed ? styles.pressed : null
			]}
			onPress={() => openCreateTaskSheet({ source })}
			onPressIn={() => setIsPressed(true)}
			onPressOut={() => setIsPressed(false)}
		>
			<Feather name="plus" size={28} color={solenneColors.surface} />
		</Pressable>
	);
};

const styles = StyleSheet.create({
	fab: {
		alignItems: "center",
		backgroundColor: solenneColors.sage,
		borderRadius: solenneRadii.full,
		bottom: nativeTabBarClearance,
		height: 56,
		justifyContent: "center",
		position: "absolute",
		right: solenneSpacing[4],
		width: 56,
		zIndex: 10
	},
	pressed: {
		opacity: 0.75,
		transform: [{ scale: 0.98 }]
	}
});
