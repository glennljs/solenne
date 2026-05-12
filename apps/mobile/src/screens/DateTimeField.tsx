import { Text, View } from "react-native";

import { NativeDateTimePicker } from "@/design/primitives";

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
	onTimeChange,
}: DateTimeFieldProps) => (
	<View className="gap-2">
		<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
			{label}
		</Text>
		<View className="flex-row gap-2">
			<View className="flex-1">
				<NativeDateTimePicker
					mode="date"
					value={dateValue}
					onValueChange={onDateChange}
				/>
			</View>
			{!allDay ? (
				<View className="flex-1">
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
