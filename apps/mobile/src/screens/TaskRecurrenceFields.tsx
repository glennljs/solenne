import {
	RECURRENCE_END_MODE_OPTIONS,
	RECURRENCE_FREQUENCY_OPTIONS,
	RECURRENCE_WEEKDAY_OPTIONS,
} from "@solenne/planning";
import clsx from "clsx";
import { Pressable, Text, View } from "react-native";

import { Input } from "@/design/primitives";
import { DateTimeField } from "./DateTimeField";
import {
	type MobilePlanningFormState,
	replaceDatePart,
	valueToDate,
} from "./TaskSession";

const FREQUENCY_UNIT_LABELS: Record<string, string> = {
	daily: "days",
	weekly: "weeks",
	monthly: "months",
	yearly: "years",
};

type TaskRecurrenceFieldsProps = {
	form: MobilePlanningFormState;
	onFieldChange: <K extends keyof MobilePlanningFormState>(
		key: K,
		value: MobilePlanningFormState[K],
	) => void;
};

// "Repeats" section of the task editor (frequency, interval, weekdays, end
// condition), mirroring web's RecurrenceFields with the mobile pill styling.
export const TaskRecurrenceFields = ({
	form,
	onFieldChange,
}: TaskRecurrenceFieldsProps) => {
	const repeats = form.recurrenceFrequency !== "";
	const untilValue = valueToDate(form.recurrenceUntil, true);
	const toggleWeekday = (weekday: number) => {
		const next = form.recurrenceWeekdays.includes(weekday)
			? form.recurrenceWeekdays.filter((value) => value !== weekday)
			: [...form.recurrenceWeekdays, weekday];
		onFieldChange("recurrenceWeekdays", next);
	};

	return (
		<View className="gap-4">
			<View className="gap-2">
				<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
					Repeats
				</Text>
				<View className="flex-row flex-wrap gap-[6px]">
					{RECURRENCE_FREQUENCY_OPTIONS.map(({ value, label }) => {
						const selected = form.recurrenceFrequency === value;
						return (
							<Pressable
								key={value || "never"}
								className={clsx(
									"rounded-full border px-3 py-[6px]",
									selected
										? "bg-sage border-sage"
										: "bg-oat-light border-oat-light",
								)}
								onPress={() => onFieldChange("recurrenceFrequency", value)}
							>
								<Text
									className={clsx(
										"font-body-medium text-[13px]",
										selected ? "text-surface" : "text-espresso-50",
									)}
								>
									{label}
								</Text>
							</Pressable>
						);
					})}
				</View>
			</View>

			{repeats ? (
				<View className="gap-2">
					<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
						Every
					</Text>
					<View className="items-center flex-row gap-2">
						<Input
							keyboardType="number-pad"
							placeholder="1"
							value={form.recurrenceInterval}
							style={{ width: 72 }}
							onChangeText={(text) => onFieldChange("recurrenceInterval", text)}
						/>
						<Text className="text-espresso-50 font-body text-[13px]">
							{FREQUENCY_UNIT_LABELS[form.recurrenceFrequency] ?? ""}
						</Text>
					</View>
				</View>
			) : null}

			{repeats && form.recurrenceFrequency === "weekly" ? (
				<View className="gap-2">
					<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
						On days
					</Text>
					<View className="flex-row flex-wrap gap-[6px]">
						{RECURRENCE_WEEKDAY_OPTIONS.map(({ value, label }) => {
							const selected = form.recurrenceWeekdays.includes(value);
							return (
								<Pressable
									key={value}
									className={clsx(
										"rounded-full border px-3 py-[6px]",
										selected
											? "bg-sage border-sage"
											: "bg-oat-light border-oat-light",
									)}
									onPress={() => toggleWeekday(value)}
								>
									<Text
										className={clsx(
											"font-body-medium text-[13px]",
											selected ? "text-surface" : "text-espresso-50",
										)}
									>
										{label}
									</Text>
								</Pressable>
							);
						})}
					</View>
				</View>
			) : null}

			{repeats ? (
				<View className="gap-2">
					<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
						Ends
					</Text>
					<View className="flex-row flex-wrap gap-[6px]">
						{RECURRENCE_END_MODE_OPTIONS.map(({ value, label }) => {
							const selected = form.recurrenceEndMode === value;
							return (
								<Pressable
									key={value}
									className={clsx(
										"rounded-full border px-3 py-[6px]",
										selected
											? "bg-sage border-sage"
											: "bg-oat-light border-oat-light",
									)}
									onPress={() => onFieldChange("recurrenceEndMode", value)}
								>
									<Text
										className={clsx(
											"font-body-medium text-[13px]",
											selected ? "text-surface" : "text-espresso-50",
										)}
									>
										{label}
									</Text>
								</Pressable>
							);
						})}
					</View>
					{form.recurrenceEndMode === "onDate" ? (
						<DateTimeField
							label="End date"
							dateValue={untilValue}
							timeValue={untilValue}
							allDay
							onDateChange={(date) =>
								onFieldChange(
									"recurrenceUntil",
									replaceDatePart(form.recurrenceUntil, true, date).slice(
										0,
										10,
									),
								)
							}
							onTimeChange={() => undefined}
						/>
					) : null}
					{form.recurrenceEndMode === "afterCount" ? (
						<View className="items-center flex-row gap-2">
							<Input
								keyboardType="number-pad"
								placeholder="10"
								value={form.recurrenceCount}
								style={{ width: 72 }}
								onChangeText={(text) => onFieldChange("recurrenceCount", text)}
							/>
							<Text className="text-espresso-50 font-body text-[13px]">
								times
							</Text>
						</View>
					) : null}
				</View>
			) : null}
		</View>
	);
};
