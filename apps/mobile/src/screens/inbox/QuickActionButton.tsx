import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable } from "react-native";

import { solenneColors } from "@/design/tokens";

type FeatherIconName = ComponentProps<typeof Feather>["name"];

export type QuickAction = {
	key: string;
	icon: FeatherIconName;
	label: string;
	tone?: "neutral" | "success";
	onPress?: () => void;
	disabled?: boolean;
};

type QuickActionButtonProps = {
	icon: FeatherIconName;
	label: string;
	tone?: "neutral" | "success";
	onPress?: () => void;
	disabled?: boolean;
};

export const QuickActionButton = ({
	icon,
	label,
	tone = "neutral",
	onPress,
	disabled = false,
}: QuickActionButtonProps) => {
	const color =
		tone === "success" ? solenneColors.sage : solenneColors.espresso50;
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			disabled={disabled}
			className="items-center rounded-full h-8 w-8 justify-center"
			style={disabled ? { opacity: 0.45 } : undefined}
			onPress={onPress}
		>
			<Feather name={icon} size={15} color={color} />
		</Pressable>
	);
};
