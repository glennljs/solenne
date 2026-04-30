import { StyleSheet, type TextInputProps } from "react-native";

import { Input } from "@/design/primitives/Input";

export const Textarea = (props: TextInputProps) => (
	<Input multiline numberOfLines={4} style={[styles.textarea, props.style]} {...props} />
);

const styles = StyleSheet.create({
	textarea: {
		minHeight: 112,
		textAlignVertical: "top"
	}
});
