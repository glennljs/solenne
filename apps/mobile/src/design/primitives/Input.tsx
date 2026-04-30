import { useState } from "react";
import { StyleSheet, TextInput, type TextInputProps } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneRadii } from "@/design/tokens";

export const Input = ({ onFocus, onBlur, style, ...props }: TextInputProps) => {
	const [focused, setFocused] = useState(false);

	return (
		<TextInput
			placeholderTextColor={solenneColors.espresso50}
			style={[styles.input, focused ? styles.focused : null, style]}
			onBlur={(event) => {
				setFocused(false);
				onBlur?.(event);
			}}
			onFocus={(event) => {
				setFocused(true);
				onFocus?.(event);
			}}
			{...props}
		/>
	);
};

const styles = StyleSheet.create({
	input: {
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 16,
		minHeight: 44,
		paddingHorizontal: 14,
		paddingVertical: 10
	},
	focused: {
		borderColor: solenneColors.sage
	}
});
