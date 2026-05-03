import DateTimePicker, {
	type DateTimePickerEvent
} from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { Label } from "@/design/primitives/Label";
import { Sheet } from "@/design/primitives/Sheet";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

type NativeDateTimePickerProps = {
	label?: string;
	mode?: "date" | "time";
	onValueChange: (value: Date) => void;
	value: Date;
};

export const NativeDateTimePicker = ({
	label,
	mode = "date",
	onValueChange,
	value
}: NativeDateTimePickerProps) => {
	const [open, setOpen] = useState(false);
	const [isTriggerPressed, setIsTriggerPressed] = useState(false);
	const formattedValue =
		mode === "date"
			? value.toLocaleDateString(undefined, {
					month: "short",
					day: "numeric",
					year: "numeric"
				})
			: value.toLocaleTimeString(undefined, {
					hour: "numeric",
					minute: "2-digit"
				});

	return (
		<View style={styles.root}>
			{label ? <Label>{label}</Label> : null}
			<Pressable
				style={[styles.trigger, isTriggerPressed ? styles.pressed : null]}
				onPressIn={() => setIsTriggerPressed(true)}
				onPressOut={() => setIsTriggerPressed(false)}
				onPress={() => setOpen(true)}
			>
				<Text style={styles.value}>{formattedValue}</Text>
			</Pressable>
			{Platform.OS === "ios" ? (
				<Sheet open={open} title={label} onOpenChange={setOpen}>
					<DateTimePicker
						display="spinner"
						mode={mode}
						value={value}
						onChange={(_: DateTimePickerEvent, date?: Date) => {
							if (date) {
								onValueChange(date);
							}
						}}
					/>
				</Sheet>
			) : open ? (
				<DateTimePicker
					mode={mode}
					value={value}
					onChange={(_: DateTimePickerEvent, date?: Date) => {
						setOpen(false);
						if (date) {
							onValueChange(date);
						}
					}}
				/>
			) : null}
		</View>
	);
};

const styles = StyleSheet.create({
	root: {
		gap: solenneSpacing[2]
	},
	trigger: {
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		justifyContent: "center",
		minHeight: 44,
		paddingHorizontal: 14,
		paddingVertical: 10
	},
	pressed: {
		backgroundColor: solenneColors.surfaceHover
	},
	value: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 16
	}
});
