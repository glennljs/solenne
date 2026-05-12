import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable } from "react-native";

import { solenneColors, solenneShadows } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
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
			className="absolute items-center justify-center rounded-full bg-sage h-14 w-14 z-10"
			style={[
				solenneShadows.md,
				{ bottom: nativeTabBarClearance, right: 16 },
				isPressed ? { opacity: 0.75, transform: [{ scale: 0.98 }] } : null,
			]}
			onPress={() => {
				if (source === "calendar") {
					trackEvent("calendar_create_started", { source: "fab" });
				}
				openCreateTaskSheet({ source });
			}}
			onPressIn={() => setIsPressed(true)}
			onPressOut={() => setIsPressed(false)}
		>
			<Feather name="plus" size={28} color={solenneColors.surface} />
		</Pressable>
	);
};
