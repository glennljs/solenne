import { Feather } from "@expo/vector-icons";
import { Pressable } from "react-native";

import { solenneColors } from "@/design/tokens";

import type { FeatherIconName } from "./calendarUtils";

type NavButtonProps = {
	icon: FeatherIconName;
	label: string;
	onPress: () => void;
};

export const NavButton = ({ icon, label, onPress }: NavButtonProps) => (
	<Pressable
		accessibilityRole="button"
		accessibilityLabel={label}
		hitSlop={8}
		onPress={onPress}
		className="items-center bg-surface border-oat border rounded-full h-9 w-9 justify-center active:bg-surface-hover"
	>
		<Feather name={icon} size={18} color={solenneColors.espresso} />
	</Pressable>
);
