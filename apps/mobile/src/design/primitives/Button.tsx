import clsx from "clsx";
import { type ReactNode, useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	type PressableProps,
	type StyleProp,
	Text,
	type ViewStyle,
} from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

export type ButtonVariant =
	| "primary"
	| "secondary"
	| "outline"
	| "ghost"
	| "muted"
	| "accent"
	| "danger"
	| "dangerGhost";

type ButtonProps = Omit<PressableProps, "children" | "style"> & {
	children: string;
	leadingIcon?: ReactNode;
	trailingIcon?: ReactNode;
	isLoading?: boolean;
	size?: "sm" | "md" | "lg";
	style?: StyleProp<ViewStyle>;
	variant?: ButtonVariant;
};

const dangerTint = mixColor(solenneColors.typeDeadline, 0.12);

const buttonSizeClasses: Record<"sm" | "md" | "lg", string> = {
	sm: "min-h-[32px] px-[14px] py-[6px]",
	md: "min-h-[40px] px-4 py-[9px]",
	lg: "min-h-[48px] px-5 py-3",
};

const buttonTextSizeClasses: Record<"sm" | "md" | "lg", string> = {
	sm: "text-[13px] leading-[18px]",
	md: "text-[15px] leading-[20px]",
	lg: "text-[16px] leading-[22px]",
};

// Variants that can be fully expressed as className
const buttonVariantContainerClasses: Partial<Record<ButtonVariant, string>> = {
	primary: "bg-sage border-sage",
	secondary: "bg-sage-light border-sage-light",
	outline: "bg-transparent border-oat",
	ghost: "bg-transparent border-transparent",
	muted: "bg-oat-light border-oat-light",
	accent: "bg-transparent border-transparent",
	dangerGhost: "bg-transparent border-transparent",
};

// Variants that need computed colors as inline style
const buttonVariantContainerStyles: Partial<
	Record<ButtonVariant, { backgroundColor: string; borderColor: string }>
> = {
	danger: { backgroundColor: dangerTint, borderColor: dangerTint },
};

const buttonVariantTextClasses: Partial<Record<ButtonVariant, string>> = {
	primary: "text-surface",
	secondary: "text-sage-dark",
	outline: "text-espresso",
	ghost: "text-espresso-50",
	muted: "text-espresso-50",
	accent: "text-sage",
};

// Full color map for all variants (used for ActivityIndicator)
const buttonVariantTextColors: Record<ButtonVariant, string> = {
	primary: solenneColors.surface,
	secondary: solenneColors.sageDark,
	outline: solenneColors.espresso,
	ghost: solenneColors.espresso50,
	muted: solenneColors.espresso50,
	accent: solenneColors.sage,
	danger: solenneColors.typeDeadline,
	dangerGhost: solenneColors.typeDeadline,
};

// Variants where text color is not in theme (needs inline style on Text)
const buttonVariantInlineTextColors: Partial<Record<ButtonVariant, string>> = {
	danger: solenneColors.typeDeadline,
	dangerGhost: solenneColors.typeDeadline,
};

export const Button = ({
	children,
	disabled,
	isLoading = false,
	leadingIcon,
	onPressIn,
	onPressOut,
	size = "md",
	style,
	trailingIcon,
	variant = "primary",
	...pressableProps
}: ButtonProps) => {
	const [isPressed, setIsPressed] = useState(false);
	const isDisabled = disabled || isLoading;

	const containerClassName = clsx(
		"items-center rounded-lg border flex-row gap-2 justify-center",
		buttonSizeClasses[size],
		buttonVariantContainerClasses[variant],
		isPressed && !isDisabled && "opacity-70",
		isDisabled && "opacity-[0.55]",
	);

	const activityColor = buttonVariantTextColors[variant];
	const textColor = buttonVariantInlineTextColors[variant];
	const textClassName = clsx(
		"font-body-medium tracking-[0.1px] text-center",
		buttonTextSizeClasses[size],
		buttonVariantTextClasses[variant],
	);

	return (
		<Pressable
			{...pressableProps}
			accessibilityRole="button"
			className={containerClassName}
			disabled={isDisabled}
			style={[buttonVariantContainerStyles[variant], style]}
			onPressIn={(event) => {
				setIsPressed(true);
				onPressIn?.(event);
			}}
			onPressOut={(event) => {
				setIsPressed(false);
				onPressOut?.(event);
			}}
		>
			{isLoading ? (
				<ActivityIndicator color={activityColor} />
			) : (
				<>
					{leadingIcon}
					<Text
						className={textClassName}
						style={textColor ? { color: textColor } : undefined}
					>
						{children}
					</Text>
					{trailingIcon}
				</>
			)}
		</Pressable>
	);
};
