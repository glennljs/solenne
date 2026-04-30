import { useState, type ReactNode } from "react";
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
	onPressIn,
	onPressOut,
	size = "md",
	style,
	variant = "outline",
	...pressableProps
}: IconButtonProps) => {
	const [isPressed, setIsPressed] = useState(false);

	return (
		<Pressable
			{...pressableProps}
			accessibilityRole="button"
			disabled={disabled}
			style={[
				styles.base,
				sizes[size],
				variants[variant],
				isPressed && !disabled ? styles.pressed : null,
				disabled ? styles.disabled : null,
				style
			]}
			onPressIn={(event) => {
				setIsPressed(true);
				onPressIn?.(event);
			}}
			onPressOut={(event) => {
				setIsPressed(false);
				onPressOut?.(event);
			}}
		>
			{children}
		</Pressable>
	);
};

const styles = StyleSheet.create({
	base: {
		alignItems: "center",
		borderRadius: solenneRadii.lg,
		justifyContent: "center"
	},
	pressed: { opacity: 0.7 },
	disabled: { opacity: 0.55 }
});

const sizes = StyleSheet.create({
	sm: { height: 32, width: 32 },
	md: { height: 40, width: 40 },
	lg: { height: 48, width: 48 }
});

const variants = StyleSheet.create({
	solid: {
		backgroundColor: solenneColors.sage
	},
	outline: {
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderWidth: 1
	},
	ghost: {
		backgroundColor: "transparent"
	}
});
