import { StyleSheet, TextInput, type TextInputProps } from "react-native";

import { solenneColors, solenneFonts, solenneRadii } from "@/design/tokens";

export const Input = (props: TextInputProps) => (
	<TextInput
		placeholderTextColor={solenneColors.espresso50}
		style={[styles.input, props.style]}
		{...props}
	/>
);

const styles = StyleSheet.create({
	input: {
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.md,
		borderWidth: 1,
		color: solenneColors.espresso,
		fontFamily: solenneFonts.body,
		fontSize: 16,
		minHeight: 46,
		paddingHorizontal: 14,
		paddingVertical: 10
	}
});
