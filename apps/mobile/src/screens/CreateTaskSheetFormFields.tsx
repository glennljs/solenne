import type { PlanningTimingMode } from "@solenne/planning";
import clsx from "clsx";
import type { ReactNode } from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";

import { Input } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";

import {
	firstInitial,
	ITEM_TYPES,
	type MobilePlanningFormState,
	replaceDatePart,
	replaceTimePart,
	SCREEN_HEIGHT,
	TIMING_OPTIONS,
	valueToDate,
} from "./CreateTaskSheetSession";
import type { CreateTaskSheetMembers } from "./CreateTaskSheetEditorTypes";
import { DateTimeField } from "./DateTimeField";

type CreateTaskSheetFormFieldsProps = {
	form: MobilePlanningFormState;
	members: CreateTaskSheetMembers;
	showAssignee: boolean;
	hasTiming: boolean;
	onFieldChange: <K extends keyof MobilePlanningFormState>(
		key: K,
		value: MobilePlanningFormState[K],
	) => void;
	onAllDayChange: (checked: boolean) => void;
	onTimingModeChange: (mode: PlanningTimingMode) => void;
	children?: ReactNode;
};

export const CreateTaskSheetFormFields = ({
	form,
	members,
	showAssignee,
	hasTiming,
	onFieldChange,
	onAllDayChange,
	onTimingModeChange,
	children,
}: CreateTaskSheetFormFieldsProps) => {
	const startValue = valueToDate(form.startAt, form.allDay);
	const endValue = valueToDate(form.endAt, form.allDay);
	const dueValue = valueToDate(form.dueAt, form.allDay);

	return (
		<ScrollView
			keyboardShouldPersistTaps="handled"
			showsVerticalScrollIndicator={false}
			style={{ flexGrow: 0, maxHeight: SCREEN_HEIGHT * 0.5 }}
		>
			<View className="gap-4">
				<View className="gap-2">
					<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
						Type
					</Text>
					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						className="-mx-1"
					>
						<View className="flex-row flex-wrap gap-[6px]">
							{ITEM_TYPES.map(({ value, label, color }) => {
								const selected = form.itemType === value;
								return (
									<Pressable
										key={value}
										className="rounded-full border px-3 py-[6px]"
										style={
											selected
												? {
														backgroundColor: mixColor(color, 0.26, "#ffffff"),
														borderColor: mixColor(color, 0.42, "#ffffff"),
													}
												: {
														backgroundColor: solenneColors.oatLight,
														borderColor: solenneColors.oatLight,
													}
										}
										onPress={() => onFieldChange("itemType", value)}
									>
										<Text
											className="font-body-medium text-[13px]"
											style={
												selected
													? { color: mixColor(color, 0.74, "#000000") }
													: { color: solenneColors.espresso50 }
											}
										>
											{label}
										</Text>
									</Pressable>
								);
							})}
						</View>
					</ScrollView>
				</View>

				<View className="gap-2">
					<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
						Category
					</Text>
					<View className="flex-row flex-wrap gap-[6px]">
						{(
							[
								{ value: "action", label: "Action" },
								{ value: "fyi", label: "FYI" },
							] as const
						).map(({ value, label }) => {
							const selected = form.actionability === value;
							return (
								<Pressable
									key={value}
									className={clsx(
										"rounded-full border px-3 py-[6px]",
										selected
											? "bg-sage border-sage"
											: "bg-oat-light border-oat-light",
									)}
									onPress={() => onFieldChange("actionability", value)}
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

				<View className="gap-2">
					<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
						Timing
					</Text>
					<View className="flex-row flex-wrap gap-[6px]">
						{TIMING_OPTIONS.map(({ value, label }) => {
							const selected = form.timingMode === value;
							return (
								<Pressable
									key={value}
									className={clsx(
										"rounded-full border px-3 py-[6px]",
										selected
											? "bg-sage border-sage"
											: "bg-oat-light border-oat-light",
									)}
									onPress={() => onTimingModeChange(value)}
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

				{form.timingMode === "start" || form.timingMode === "range" ? (
					<DateTimeField
						label="Start"
						dateValue={startValue}
						timeValue={startValue}
						allDay={form.allDay}
						onDateChange={(date) =>
							onFieldChange(
								"startAt",
								replaceDatePart(form.startAt, form.allDay, date),
							)
						}
						onTimeChange={(time) =>
							onFieldChange(
								"startAt",
								replaceTimePart(form.startAt, form.allDay, time),
							)
						}
					/>
				) : null}

				{form.timingMode === "range" ? (
					<DateTimeField
						label={form.allDay ? "Ends on" : "End"}
						dateValue={endValue}
						timeValue={endValue}
						allDay={form.allDay}
						onDateChange={(date) =>
							onFieldChange(
								"endAt",
								replaceDatePart(form.endAt, form.allDay, date),
							)
						}
						onTimeChange={(time) =>
							onFieldChange(
								"endAt",
								replaceTimePart(form.endAt, form.allDay, time),
							)
						}
					/>
				) : null}

				{form.timingMode === "due" ? (
					<DateTimeField
						label="Due"
						dateValue={dueValue}
						timeValue={dueValue}
						allDay={form.allDay}
						onDateChange={(date) =>
							onFieldChange(
								"dueAt",
								replaceDatePart(form.dueAt, form.allDay, date),
							)
						}
						onTimeChange={(time) =>
							onFieldChange(
								"dueAt",
								replaceTimePart(form.dueAt, form.allDay, time),
							)
						}
					/>
				) : null}

				{hasTiming ? (
					<View className="items-center flex-row justify-between">
						<Text className="text-espresso-75 font-body text-[15px]">
							All-day
						</Text>
						<Switch
							value={form.allDay}
							onValueChange={onAllDayChange}
							trackColor={{
								true: solenneColors.sage,
								false: solenneColors.oat,
							}}
							thumbColor={solenneColors.surface}
						/>
					</View>
				) : null}

				{showAssignee ? (
					<View className="gap-2">
						<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
							Assignee
						</Text>
						<View className="flex-row flex-wrap gap-[6px]">
							<Pressable
								className={clsx(
									"rounded-full border px-3 py-[6px]",
									!form.ownerUserId
										? "bg-sage border-sage"
										: "bg-oat-light border-oat-light",
								)}
								onPress={() => onFieldChange("ownerUserId", "")}
							>
								<Text
									className={clsx(
										"font-body-medium text-[13px]",
										!form.ownerUserId ? "text-surface" : "text-espresso-50",
									)}
								>
									Unassigned
								</Text>
							</Pressable>
							{members?.map(({ user }) => {
								const firstName =
									user.name?.split(" ")[0] ?? user.email?.split("@")[0] ?? "?";
								const selected = form.ownerUserId === user._id;
								return (
									<Pressable
										key={user._id}
										className={clsx(
											"rounded-full border px-3 py-[6px] items-center flex-row gap-[6px]",
											selected
												? "bg-sage border-sage"
												: "bg-oat-light border-oat-light",
										)}
										onPress={() => onFieldChange("ownerUserId", user._id)}
									>
										<View
											className={clsx(
												"items-center rounded-full h-4 w-4 justify-center",
												selected ? "bg-sage-dark" : "bg-stone",
											)}
										>
											<Text className="text-surface font-body-bold text-[9px] leading-[12px]">
												{firstInitial(user.name ?? user.email ?? "")}
											</Text>
										</View>
										<Text
											className={clsx(
												"font-body-medium text-[13px]",
												selected ? "text-surface" : "text-espresso-50",
											)}
										>
											{firstName}
										</Text>
									</Pressable>
								);
							})}
						</View>
					</View>
				) : null}

				<View className="gap-2">
					<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
						Location
					</Text>
					<Input
						placeholder="Add a location"
						value={form.location}
						onChangeText={(text) => onFieldChange("location", text)}
					/>
				</View>

				<View className="gap-2">
					<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
						Notes
					</Text>
					<Input
						multiline
						numberOfLines={2}
						placeholder="Add notes or details"
						value={form.summary}
						style={{ minHeight: 68, textAlignVertical: "top" }}
						onChangeText={(text) => onFieldChange("summary", text)}
					/>
				</View>

				{children}
			</View>
		</ScrollView>
	);
};
