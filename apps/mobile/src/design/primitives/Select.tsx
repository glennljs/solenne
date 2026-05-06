import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { Label } from "@/design/primitives/Label";
import { Sheet } from "@/design/primitives/Sheet";
import type { SheetRef } from "@/design/primitives/Sheet";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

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
	const sheetRef = useRef<SheetRef>(null);
	const [isTriggerPressed, setIsTriggerPressed] = useState(false);
	const selectedOption = options.find((option) => option.value === value);

	return (
		<View style={styles.root}>
			{label ? <Label>{label}</Label> : null}
			<Pressable
				accessibilityRole="button"
				style={[styles.trigger, isTriggerPressed ? styles.pressed : null]}
				onPressIn={() => setIsTriggerPressed(true)}
				onPressOut={() => setIsTriggerPressed(false)}
				onPress={() => sheetRef.current?.present()}
			>
				<Text style={[styles.value, selectedOption ? null : styles.placeholder]}>
					{selectedOption?.label ?? placeholder}
				</Text>
				<View style={styles.chevron} />
			</Pressable>
			<Sheet ref={sheetRef} stackBehavior="push" title={label ?? placeholder}>
				<BottomSheetScrollView contentContainerStyle={styles.options}>
					{options.map((option) => {
						const selected = option.value === value;

						return (
							<Pressable
								key={option.value}
								accessibilityRole="button"
								style={[styles.option, selected ? styles.selectedOption : null]}
								onPress={() => {
									onValueChange(option.value);
									sheetRef.current?.dismiss();
								}}
							>
								<Text
									style={[styles.optionText, selected ? styles.selectedOptionText : null]}
								>
									{option.label}
								</Text>
							</Pressable>
						);
					})}
				</BottomSheetScrollView>
			</Sheet>
		</View>
	);
};

const styles = StyleSheet.create({
	root: {
		gap: solenneSpacing[2]
	},
	trigger: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		flexDirection: "row",
		justifyContent: "space-between",
		minHeight: 44,
		paddingHorizontal: 14,
		paddingVertical: 10
	},
	pressed: {
		backgroundColor: solenneColors.surfaceHover
	},
	value: {
		color: solenneColors.espresso,
		flex: 1,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 16
	},
	placeholder: {
		color: solenneColors.espresso50
	},
	chevron: {
		borderLeftColor: "transparent",
		borderLeftWidth: 5,
		borderRightColor: "transparent",
		borderRightWidth: 5,
		borderStyle: "solid",
		borderTopColor: solenneColors.espresso50,
		borderTopWidth: 6,
		height: 0,
		marginLeft: solenneSpacing[2],
		width: 0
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
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 16
	},
	selectedOptionText: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyBold
	}
});
