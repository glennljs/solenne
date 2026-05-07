import { StyleSheet, Text, View } from "react-native";

import { NativeDateTimePicker } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";

type DateTimeFieldProps = {
	label: string;
	dateValue: Date;
	timeValue: Date;
	allDay: boolean;
	onDateChange: (d: Date) => void;
	onTimeChange: (d: Date) => void;
};

export const DateTimeField = ({
	label,
	dateValue,
	timeValue,
	allDay,
	onDateChange,
	onTimeChange
}: DateTimeFieldProps) => (
	<View style={styles.root}>
		<Text style={styles.label}>{label}</Text>
		<View style={styles.row}>
			<View style={styles.cell}>
				<NativeDateTimePicker
					mode="date"
					value={dateValue}
					onValueChange={onDateChange}
				/>
			</View>
			{!allDay ? (
				<View style={styles.cell}>
					<NativeDateTimePicker
						mode="time"
						value={timeValue}
						onValueChange={onTimeChange}
					/>
				</View>
			) : null}
		</View>
	</View>
);

const styles = StyleSheet.create({
	root: { gap: solenneSpacing[2] },
	label: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 10,
		letterSpacing: 1.4,
		textTransform: "uppercase"
	},
	row: { flexDirection: "row", gap: solenneSpacing[2] },
	cell: { flex: 1 }
});
