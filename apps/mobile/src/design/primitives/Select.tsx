import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Sheet } from "@/design/primitives/Sheet";
import { solenneColors, solenneFonts, solenneRadii, solenneSpacing } from "@/design/tokens";

type SelectOption = {
	label: string;
	value: string;
};

type SelectProps = {
	label?: string;
	onValueChange: (value: string) => void;
	options: SelectOption[];
	placeholder?: string;
	value?: string;
};

export const Select = ({
	label,
	onValueChange,
	options,
	placeholder = "Select",
	value
}: SelectProps) => {
	const [open, setOpen] = useState(false);
	const selectedOption = options.find((option) => option.value === value);

	return (
		<View style={styles.root}>
			{label ? <Text style={styles.label}>{label}</Text> : null}
			<Pressable
				accessibilityRole="button"
				style={({ pressed }) => [styles.trigger, pressed ? styles.pressed : null]}
				onPress={() => setOpen(true)}
			>
				<Text style={[styles.value, selectedOption ? null : styles.placeholder]}>
					{selectedOption?.label ?? placeholder}
				</Text>
				<Text style={styles.chevron}>⌄</Text>
			</Pressable>
			<Sheet open={open} title={label ?? placeholder} onOpenChange={setOpen}>
				<View style={styles.options}>
					{options.map((option) => {
						const selected = option.value === value;

						return (
							<Pressable
								key={option.value}
								accessibilityRole="button"
								style={[styles.option, selected ? styles.selectedOption : null]}
								onPress={() => {
									onValueChange(option.value);
									setOpen(false);
								}}
							>
								<Text style={[styles.optionText, selected ? styles.selectedOptionText : null]}>
									{option.label}
								</Text>
							</Pressable>
						);
					})}
				</View>
			</Sheet>
		</View>
	);
};

const styles = StyleSheet.create({
	root: {
		gap: solenneSpacing[2]
	},
	label: {
		color: solenneColors.espresso75,
		fontFamily: solenneFonts.body,
		fontSize: 13,
		fontWeight: "700"
	},
	trigger: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.md,
		borderWidth: 1,
		flexDirection: "row",
		minHeight: 46,
		paddingHorizontal: 14
	},
	pressed: {
		backgroundColor: solenneColors.surfaceHover
	},
	value: {
		color: solenneColors.espresso,
		flex: 1,
		fontFamily: solenneFonts.body,
		fontSize: 16
	},
	placeholder: {
		color: solenneColors.espresso50
	},
	chevron: {
		color: solenneColors.espresso50,
		fontFamily: solenneFonts.body,
		fontSize: 18
	},
	options: {
		gap: solenneSpacing[2]
	},
	option: {
		borderRadius: solenneRadii.md,
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[3]
	},
	selectedOption: {
		backgroundColor: solenneColors.sageLight
	},
	optionText: {
		color: solenneColors.espresso,
		fontFamily: solenneFonts.body,
		fontSize: 16
	},
	selectedOptionText: {
		color: solenneColors.sageDark,
		fontWeight: "700"
	}
});
