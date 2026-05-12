import clsx from "clsx";
import type { ReactNode } from "react";
import {
	Pressable,
	type PressableProps,
	type StyleProp,
	type ViewStyle,
} from "react-native";

type IconButtonProps = Omit<PressableProps, "children" | "style"> & {
	children: ReactNode;
	size?: "sm" | "md" | "lg";
	style?: StyleProp<ViewStyle>;
	variant?: "solid" | "outline" | "ghost";
};

const sizeClasses: Record<"sm" | "md" | "lg", string> = {
	sm: "h-8 w-8",
	md: "h-10 w-10",
	lg: "h-12 w-12",
};

const variantClasses: Record<"solid" | "outline" | "ghost", string> = {
	solid: "bg-sage",
	outline: "bg-surface border border-oat",
	ghost: "bg-transparent",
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
	return (
		<Pressable
			{...pressableProps}
			accessibilityRole="button"
			disabled={disabled}
			className={clsx(
				"items-center justify-center rounded-lg",
				sizeClasses[size],
				variantClasses[variant],
				disabled && "opacity-[0.55]",
			)}
			style={style}
			onPressIn={onPressIn}
			onPressOut={onPressOut}
		>
			{children}
		</Pressable>
	);
};
