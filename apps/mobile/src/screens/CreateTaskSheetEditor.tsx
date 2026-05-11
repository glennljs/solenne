import {
	buildEditablePlanningPayload,
	formatInputValue,
	type PlanningTimingMode,
	parseInputValue,
	setPlanningTimingMode,
} from "@solenne/planning";
import clsx from "clsx";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { type RefObject, useState } from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";

import { api } from "@/convex/api";
import { Button, Input, Textarea } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { mixColor, solenneColors } from "@/design/tokens";

import {
	type CreateTaskSheetRequest,
	firstInitial,
	ITEM_TYPES,
	type MobilePlanningFormState,
	replaceDatePart,
	replaceTimePart,
	SCREEN_HEIGHT,
	TIMING_OPTIONS,
	valueToDate,
} from "./CreateTaskSheetSession";
import { DateTimeField } from "./DateTimeField";

type CreateTaskSheetEditorProps = {
	sheetRef: RefObject<SheetRef | null>;
	request: CreateTaskSheetRequest;
	initialForm: MobilePlanningFormState;
	household:
		| FunctionReturnType<typeof api.households.getCurrentHousehold>
		| undefined;
	members:
		| FunctionReturnType<typeof api.household_members.getMembersWithUsers>
		| undefined;
};

export const CreateTaskSheetEditor = ({
	sheetRef,
	request,
	initialForm,
	household,
	members,
}: CreateTaskSheetEditorProps) => {
	const createItem = useMutation(api.items.create);
	const updateItem = useMutation(api.items.update);
	const updateCandidate = useMutation(api.ingestion.updateCandidate);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);

	const [form, setForm] = useState<MobilePlanningFormState>(() => initialForm);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const updateField = <K extends keyof MobilePlanningFormState>(
		key: K,
		value: MobilePlanningFormState[K],
	) => {
		setForm((current) => ({ ...current, [key]: value }));
	};

	const handleTimingModeChange = (mode: PlanningTimingMode) => {
		setForm((current) => setPlanningTimingMode(current, mode));
	};

	const handleAllDayChange = (checked: boolean) => {
		setForm((current) => {
			const startAt = parseInputValue(current.startAt, current.allDay);
			const endAt = parseInputValue(current.endAt, current.allDay);
			const dueAt = parseInputValue(current.dueAt, current.allDay);
			return {
				...current,
				allDay: checked,
				startAt: formatInputValue(startAt ?? undefined, checked),
				endAt: formatInputValue(endAt ?? undefined, checked),
				dueAt: formatInputValue(dueAt ?? undefined, checked),
			};
		});
	};

	const handleSave = async () => {
		if (request.mode === "create" && !household) return;

		try {
			const payload = buildEditablePlanningPayload(form);
			setIsSaving(true);
			setError(null);
			if (request.mode === "item") {
				await updateItem({
					itemId: request.itemId,
					type: payload.type,
					title: payload.title,
					actionability: payload.actionability,
					summary: payload.summary,
					location: payload.location,
					ownerUserId: payload.ownerUserId,
					allDay: payload.allDay,
					startAt: payload.startAt,
					endAt: payload.endAt,
					dueAt: payload.dueAt,
				});
			} else if (request.mode === "candidate") {
				await updateCandidate({
					candidateId: request.candidate._id,
					itemType: payload.type,
					title: payload.title,
					actionability: payload.actionability,
					summary: payload.summary,
					location: payload.location,
					allDay: payload.allDay,
					startAt: payload.startAt,
					endAt: payload.endAt,
					dueAt: payload.dueAt,
				});
			} else if (household) {
				await createItem({
					householdId: household._id,
					type: payload.type,
					title: payload.title,
					actionability: payload.actionability,
					summary: payload.summary,
					location: payload.location,
					ownerUserId: payload.ownerUserId,
					allDay: payload.allDay,
					startAt: payload.startAt,
					endAt: payload.endAt,
					dueAt: payload.dueAt,
				});
			}
			sheetRef.current?.dismiss();
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
		} finally {
			setIsSaving(false);
		}
	};

	const handleApproveCandidate = async () => {
		if (request.mode !== "candidate") return;

		try {
			const payload = buildEditablePlanningPayload(form);
			setIsSaving(true);
			setError(null);
			await updateCandidate({
				candidateId: request.candidate._id,
				itemType: payload.type,
				title: payload.title,
				actionability: payload.actionability,
				summary: payload.summary,
				location: payload.location,
				allDay: payload.allDay,
				startAt: payload.startAt,
				endAt: payload.endAt,
				dueAt: payload.dueAt,
			});
			await approveCandidate({ candidateId: request.candidate._id });
			sheetRef.current?.dismiss();
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
		} finally {
			setIsSaving(false);
		}
	};

	const handleDismissCandidate = async () => {
		if (request.mode !== "candidate") return;

		try {
			setIsSaving(true);
			setError(null);
			await dismissCandidate({ candidateId: request.candidate._id });
			sheetRef.current?.dismiss();
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
		} finally {
			setIsSaving(false);
		}
	};

	const isEditing = request.mode === "item" || request.mode === "candidate";
	const isCandidate = request.mode === "candidate";
	const showAssignee = members !== undefined && members.length >= 2;
	const hasTiming = form.timingMode !== "none";
	const startValue = valueToDate(form.startAt, form.allDay);
	const endValue = valueToDate(form.endAt, form.allDay);
	const dueValue = valueToDate(form.dueAt, form.allDay);

	return (
		<>
			<Input
				autoFocus={!isEditing}
				placeholder="What needs to happen?"
				returnKeyType="done"
				value={form.title}
				onChangeText={(text) => {
					updateField("title", text);
					if (error && text.trim()) setError(null);
				}}
				onSubmitEditing={handleSave}
			/>

			<ScrollView
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
				style={{ maxHeight: SCREEN_HEIGHT * 0.45 }}
			>
				<View className="gap-4 pb-2">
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
											onPress={() => updateField("itemType", value)}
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
										onPress={() => updateField("actionability", value)}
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
										onPress={() => handleTimingModeChange(value)}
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
								updateField(
									"startAt",
									replaceDatePart(form.startAt, form.allDay, date),
								)
							}
							onTimeChange={(time) =>
								updateField(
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
								updateField(
									"endAt",
									replaceDatePart(form.endAt, form.allDay, date),
								)
							}
							onTimeChange={(time) =>
								updateField(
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
								updateField(
									"dueAt",
									replaceDatePart(form.dueAt, form.allDay, date),
								)
							}
							onTimeChange={(time) =>
								updateField(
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
								onValueChange={handleAllDayChange}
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
									onPress={() => updateField("ownerUserId", "")}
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
										user.name?.split(" ")[0] ??
										user.email?.split("@")[0] ??
										"?";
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
											onPress={() => updateField("ownerUserId", user._id)}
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
							onChangeText={(text) => updateField("location", text)}
						/>
					</View>

					<View className="gap-2">
						<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
							Notes
						</Text>
						<Textarea
							placeholder="Add notes or details"
							value={form.summary}
							onChangeText={(text) => updateField("summary", text)}
						/>
					</View>

					{isCandidate &&
					(request.candidate.confidenceScore !== undefined ||
						request.candidate.evidenceText) ? (
						<View className="gap-2">
							<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
								Extraction
							</Text>
							{request.candidate.confidenceScore !== undefined ? (
								<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
									{Math.round(request.candidate.confidenceScore * 100)}%
									confidence
								</Text>
							) : null}
							{request.candidate.evidenceText ? (
								<Text className="text-espresso-75 font-body text-[13px] leading-[19px]">
									{request.candidate.evidenceText}
								</Text>
							) : null}
						</View>
					) : null}
				</View>
			</ScrollView>

			{error ? (
				<Text className="text-[#a14545] font-body text-[13px] leading-[18px]">
					{error}
				</Text>
			) : null}

			{isCandidate ? (
				<View className="gap-2">
					<Button
						isLoading={isSaving}
						onPress={() => {
							void handleApproveCandidate();
						}}
					>
						Add to calendar
					</Button>
					<Button
						disabled={isSaving}
						variant="dangerGhost"
						onPress={() => {
							void handleDismissCandidate();
						}}
					>
						Dismiss
					</Button>
				</View>
			) : (
				<Button
					disabled={request.mode === "create" && !household}
					isLoading={isSaving}
					onPress={() => {
						void handleSave();
					}}
				>
					{isEditing ? "Save changes" : "Create item"}
				</Button>
			)}
		</>
	);
};
