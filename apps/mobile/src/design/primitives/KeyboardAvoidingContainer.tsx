import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";

type KeyboardAvoidingContainerProps = {
	children: ReactNode;
	className?: string;
	keyboardVerticalOffset?: number;
};

export const KeyboardAvoidingContainer = ({
	children,
	className = "flex-1",
	keyboardVerticalOffset = 0,
}: KeyboardAvoidingContainerProps) => (
	<KeyboardAvoidingView
		behavior={Platform.OS === "ios" ? "padding" : undefined}
		className={className}
		keyboardVerticalOffset={keyboardVerticalOffset}
	>
		{children}
	</KeyboardAvoidingView>
);
