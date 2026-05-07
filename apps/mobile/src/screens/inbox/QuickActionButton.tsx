import { Feather } from "@expo/vector-icons";
import { type ComponentProps } from "react";
import { Pressable, StyleSheet } from "react-native";

import { solenneColors, solenneRadii } from "@/design/tokens";

type FeatherIconName = ComponentProps<typeof Feather>["name"];

export type QuickAction = {
	key: string;
	icon: FeatherIconName;
	label: string;
	tone?: "neutral" | "success";
};

type QuickActionButtonProps = {
	icon: FeatherIconName;
	label: string;
	tone?: "neutral" | "success";
};

export const QuickActionButton = ({ icon, label, tone = "neutral" }: QuickActionButtonProps) => {
	const color = tone === "success" ? solenneColors.sage : solenneColors.espresso50;
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			style={styles.actionButton}
		>
			<Feather name={icon} size={15} color={color} />
		</Pressable>
	);
};

const styles = StyleSheet.create({
	actionButton: {
		alignItems: "center",
		borderRadius: solenneRadii.full,
		height: 32,
		justifyContent: "center",
		width: 32
	}
});
