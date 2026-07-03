import DateTimePicker from "@expo/ui/community/datetime-picker";
import clsx from "clsx";
import { useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";

import { Label } from "@/design/primitives/Label";
import type { SheetRef } from "@/design/primitives/Sheet";
import { Sheet } from "@/design/primitives/Sheet";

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
	value,
}: NativeDateTimePickerProps) => {
	const sheetRef = useRef<SheetRef>(null);
	const [androidOpen, setAndroidOpen] = useState(false);
	const [isTriggerPressed, setIsTriggerPressed] = useState(false);
	const formattedValue =
		mode === "date"
			? value.toLocaleDateString(undefined, {
					month: "short",
					day: "numeric",
					year: "numeric",
				})
			: value.toLocaleTimeString(undefined, {
					hour: "numeric",
					minute: "2-digit",
				});

	return (
		<View className="gap-2">
			{label ? <Label>{label}</Label> : null}
			<Pressable
				className={clsx(
					"bg-surface border-oat border rounded-lg justify-center min-h-[44px] px-[14px] py-[10px]",
					isTriggerPressed && "bg-surface-hover",
				)}
				onPressIn={() => setIsTriggerPressed(true)}
				onPressOut={() => setIsTriggerPressed(false)}
				onPress={() => {
					if (Platform.OS === "ios") {
						sheetRef.current?.present();
					} else {
						setAndroidOpen(true);
					}
				}}
			>
				<Text className="text-espresso font-body text-[16px]">
					{formattedValue}
				</Text>
			</Pressable>
			{Platform.OS === "ios" ? (
				<Sheet
					ref={sheetRef}
					stackBehavior="push"
					style={{ minHeight: 320 }}
					title={label}
				>
					<DateTimePicker
						display="spinner"
						mode={mode}
						style={{ height: 240 }}
						value={value}
						onValueChange={(_, date) => {
							onValueChange(date);
						}}
					/>
				</Sheet>
			) : androidOpen ? (
				<DateTimePicker
					mode={mode}
					presentation="dialog"
					value={value}
					onDismiss={() => {
						setAndroidOpen(false);
					}}
					onValueChange={(_, date) => {
						setAndroidOpen(false);
						onValueChange(date);
					}}
				/>
			) : null}
		</View>
	);
};
