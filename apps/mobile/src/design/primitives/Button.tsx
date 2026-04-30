import type { ReactNode } from "react";
import {
	ActivityIndicator,
	Pressable,
	StyleSheet,
	Text,
	type PressableProps,
	type StyleProp,
	type ViewStyle
} from "react-native";

import { solenneColors, solenneFonts, solenneRadii } from "@/design/tokens";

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

export const Button = ({
	children,
	disabled,
	isLoading = false,
	leadingIcon,
	size = "md",
	style,
	trailingIcon,
	variant = "primary",
	...pressableProps
}: ButtonProps) => {
	const isDisabled = disabled || isLoading;
	const variantStyle = buttonVariants[variant];

	return (
		<Pressable
			accessibilityRole="button"
			disabled={isDisabled}
			style={({ pressed }) => [
				styles.base,
				buttonSizes[size],
				variantStyle.container,
				pressed && !isDisabled ? styles.pressed : null,
				isDisabled ? styles.disabled : null,
				style
			]}
			{...pressableProps}
		>
			{isLoading ? (
				<ActivityIndicator color={variantStyle.text.color} />
			) : (
				<>
					{leadingIcon}
					<Text style={[styles.label, buttonTextSizes[size], variantStyle.text]}>
						{children}
					</Text>
					{trailingIcon}
				</>
			)}
		</Pressable>
	);
};

const styles = StyleSheet.create({
	base: {
		alignItems: "center",
		borderRadius: solenneRadii.md,
		borderWidth: 1,
		flexDirection: "row",
		gap: 8,
		justifyContent: "center"
	},
	label: {
		fontFamily: solenneFonts.body,
		fontWeight: "700",
		letterSpacing: 0,
		textAlign: "center"
	},
	pressed: {
		opacity: 0.72
	},
	disabled: {
		opacity: 0.48
	}
});

const buttonSizes = StyleSheet.create({
	sm: { minHeight: 34, paddingHorizontal: 12, paddingVertical: 7 },
	md: { minHeight: 42, paddingHorizontal: 16, paddingVertical: 10 },
	lg: { minHeight: 50, paddingHorizontal: 20, paddingVertical: 13 }
});

const buttonTextSizes = StyleSheet.create({
	sm: { fontSize: 13, lineHeight: 18 },
	md: { fontSize: 15, lineHeight: 20 },
	lg: { fontSize: 16, lineHeight: 22 }
});

const buttonVariants = {
	primary: {
		container: {
			backgroundColor: solenneColors.espresso,
			borderColor: solenneColors.espresso
		},
		text: { color: solenneColors.cream }
	},
	secondary: {
		container: {
			backgroundColor: solenneColors.sage,
			borderColor: solenneColors.sage
		},
		text: { color: solenneColors.surface }
	},
	outline: {
		container: {
			backgroundColor: solenneColors.surface,
			borderColor: solenneColors.oat
		},
		text: { color: solenneColors.espresso }
	},
	ghost: {
		container: {
			backgroundColor: "transparent",
			borderColor: "transparent"
		},
		text: { color: solenneColors.espresso75 }
	},
	muted: {
		container: {
			backgroundColor: solenneColors.oatLight,
			borderColor: solenneColors.oatLight
		},
		text: { color: solenneColors.espresso75 }
	},
	accent: {
		container: {
			backgroundColor: solenneColors.sageLight,
			borderColor: solenneColors.sageLight
		},
		text: { color: solenneColors.sageDark }
	},
	danger: {
		container: {
			backgroundColor: solenneColors.typeDeadline,
			borderColor: solenneColors.typeDeadline
		},
		text: { color: solenneColors.surface }
	},
	dangerGhost: {
		container: {
			backgroundColor: "transparent",
			borderColor: "transparent"
		},
		text: { color: solenneColors.typeDeadline }
	}
} as const;
