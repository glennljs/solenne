import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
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

// Primary AI entry: tap opens the full-screen "Ask Solenne" conversational surface
// (answers + natural-language capture); long-press is the power-user shortcut
// straight to the manual create sheet, so structured capture stays one gesture
// away from every screen that shows the FAB.
export const CreateTaskFab = ({ source = "inbox" }: CreateTaskFabProps) => {
	const [isPressed, setIsPressed] = useState(false);
	const router = useRouter();
	const { openCreateTaskSheet } = useCreateTaskSheet();

	return (
		<Pressable
			accessibilityLabel="Ask Solenne"
			accessibilityHint="Long press to create a task manually"
			accessibilityRole="button"
			className="absolute items-center justify-center rounded-full bg-sage h-14 w-14 z-10"
			style={[
				solenneShadows.md,
				{ bottom: nativeTabBarClearance, right: 16 },
				isPressed ? { opacity: 0.75, transform: [{ scale: 0.98 }] } : null,
			]}
			onPress={() => {
				trackEvent("ask_opened", { source });
				router.push("/ask");
			}}
			onLongPress={() => {
				trackEvent("ask_manual_create_opened", { source: "fab_longpress" });
				openCreateTaskSheet({ source });
			}}
			onPressIn={() => setIsPressed(true)}
			onPressOut={() => setIsPressed(false)}
		>
			<MaterialIcons
				name="auto-awesome"
				size={26}
				color={solenneColors.surface}
			/>
		</Pressable>
	);
};
