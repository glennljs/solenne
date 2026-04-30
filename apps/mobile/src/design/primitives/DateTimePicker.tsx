import DateTimePicker from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { Sheet } from "@/design/primitives/Sheet";
import {
	solenneColors,
	solenneFonts,
	solenneRadii,
	solenneSpacing
} from "@/design/tokens";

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
			{label ? <Text style={styles.label}>{label}</Text> : null}
			<Pressable style={styles.trigger} onPress={() => setOpen(true)}>
				<Text style={styles.value}>{formattedValue}</Text>
			</Pressable>
			{Platform.OS === "ios" ? (
				<Sheet open={open} title={label} onOpenChange={setOpen}>
					<DateTimePicker
						display="spinner"
						mode={mode}
						value={value}
						onChange={(_, date) => {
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
					onChange={(_, date) => {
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
	label: {
		color: solenneColors.espresso75,
		fontFamily: solenneFonts.body,
		fontSize: 13,
		fontWeight: "700"
	},
	trigger: {
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.md,
		borderWidth: 1,
		justifyContent: "center",
		minHeight: 46,
		paddingHorizontal: 14
	},
	value: {
		color: solenneColors.espresso,
		fontFamily: solenneFonts.body,
		fontSize: 16
	}
});
