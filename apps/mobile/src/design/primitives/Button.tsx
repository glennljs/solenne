import { useState, type ReactNode } from "react";
import {
	ActivityIndicator,
	Pressable,
	StyleSheet,
	Text,
	type PressableProps,
	type StyleProp,
	type ViewStyle
} from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii } from "@/design/tokens";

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
	const containerStyle = buttonVariantContainers[variant];
	const textStyle = buttonVariantText[variant];

	return (
		<Pressable
			{...pressableProps}
			accessibilityRole="button"
			disabled={isDisabled}
			style={[
				styles.base,
				buttonSizes[size],
				containerStyle,
				isPressed && !isDisabled ? styles.pressed : null,
				isDisabled ? styles.disabled : null,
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
			{isLoading ? (
				<ActivityIndicator color={textStyle.color} />
			) : (
				<>
					{leadingIcon}
					<Text style={[styles.label, buttonTextSizes[size], textStyle]}>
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
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		flexDirection: "row",
		gap: 8,
		justifyContent: "center"
	},
	label: {
		fontFamily: fontFamilies.bodyMedium,
		letterSpacing: 0.1,
		textAlign: "center"
	},
	pressed: {
		opacity: 0.7
	},
	disabled: {
		opacity: 0.55
	}
});

const buttonSizes = StyleSheet.create({
	sm: { minHeight: 32, paddingHorizontal: 14, paddingVertical: 6 },
	md: { minHeight: 40, paddingHorizontal: 16, paddingVertical: 9 },
	lg: { minHeight: 48, paddingHorizontal: 20, paddingVertical: 12 }
});

const buttonTextSizes = StyleSheet.create({
	sm: { fontSize: 13, lineHeight: 18 },
	md: { fontSize: 15, lineHeight: 20 },
	lg: { fontSize: 16, lineHeight: 22 }
});

const dangerTint = mixColor(solenneColors.typeDeadline, 0.12);

const buttonVariantContainers = StyleSheet.create({
	primary: {
		backgroundColor: solenneColors.sage,
		borderColor: solenneColors.sage
	},
	secondary: {
		backgroundColor: solenneColors.sageLight,
		borderColor: solenneColors.sageLight
	},
	outline: {
		backgroundColor: "transparent",
		borderColor: solenneColors.oat
	},
	ghost: {
		backgroundColor: "transparent",
		borderColor: "transparent"
	},
	muted: {
		backgroundColor: solenneColors.oatLight,
		borderColor: solenneColors.oatLight
	},
	accent: {
		backgroundColor: "transparent",
		borderColor: "transparent"
	},
	danger: {
		backgroundColor: dangerTint,
		borderColor: dangerTint
	},
	dangerGhost: {
		backgroundColor: "transparent",
		borderColor: "transparent"
	}
});

const buttonVariantText = StyleSheet.create({
	primary: { color: solenneColors.surface },
	secondary: { color: solenneColors.sageDark },
	outline: { color: solenneColors.espresso },
	ghost: { color: solenneColors.espresso50 },
	muted: { color: solenneColors.espresso50 },
	accent: { color: solenneColors.sage },
	danger: { color: solenneColors.typeDeadline },
	dangerGhost: { color: solenneColors.typeDeadline }
});
