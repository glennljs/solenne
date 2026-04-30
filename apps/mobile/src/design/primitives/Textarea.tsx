import { StyleSheet, type TextInputProps } from "react-native";

import { Input } from "@/design/primitives/Input";

export const Textarea = ({ style, ...props }: TextInputProps) => (
	<Input
		multiline
		numberOfLines={4}
		style={[styles.textarea, style]}
		{...props}
	/>
);

const styles = StyleSheet.create({
	textarea: {
		minHeight: 112,
		paddingTop: 12,
		textAlignVertical: "top"
	}
});
