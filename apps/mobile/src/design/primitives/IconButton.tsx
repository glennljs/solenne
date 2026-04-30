import type { ReactNode } from "react";
import {
	Pressable,
	StyleSheet,
	type PressableProps,
	type StyleProp,
	type ViewStyle
} from "react-native";

import { solenneColors, solenneRadii } from "@/design/tokens";

type IconButtonProps = Omit<PressableProps, "children" | "style"> & {
	children: ReactNode;
	size?: "sm" | "md" | "lg";
	style?: StyleProp<ViewStyle>;
	variant?: "solid" | "outline" | "ghost";
};

export const IconButton = ({
	children,
	disabled,
	size = "md",
	style,
	variant = "outline",
	...pressableProps
}: IconButtonProps) => (
	<Pressable
		accessibilityRole="button"
		disabled={disabled}
		style={({ pressed }) => [
			styles.base,
			sizes[size],
			variants[variant],
			pressed && !disabled ? styles.pressed : null,
			disabled ? styles.disabled : null,
			style
		]}
		{...pressableProps}
	>
		{children}
	</Pressable>
);

const styles = StyleSheet.create({
	base: {
		alignItems: "center",
		borderRadius: solenneRadii.md,
		borderWidth: 1,
		justifyContent: "center"
	},
	pressed: { opacity: 0.72 },
	disabled: { opacity: 0.48 }
});

const sizes = StyleSheet.create({
	sm: { height: 34, width: 34 },
	md: { height: 42, width: 42 },
	lg: { height: 50, width: 50 }
});

const variants = StyleSheet.create({
	solid: {
		backgroundColor: solenneColors.espresso,
		borderColor: solenneColors.espresso
	},
	outline: {
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat
	},
	ghost: {
		backgroundColor: "transparent",
		borderColor: "transparent"
	}
});
