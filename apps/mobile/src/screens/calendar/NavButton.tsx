import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";

import { solenneColors, solenneRadii } from "@/design/tokens";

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
		style={({ pressed }) => [styles.navButton, pressed ? styles.navButtonPressed : null]}
	>
		<Feather name={icon} size={18} color={solenneColors.espresso} />
	</Pressable>
);

const styles = StyleSheet.create({
	navButton: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.full,
		borderWidth: 1,
		height: 36,
		justifyContent: "center",
		width: 36
	},
	navButtonPressed: {
		backgroundColor: solenneColors.surfaceHover
	}
});
