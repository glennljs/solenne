import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
	buildEditablePlanningPayload,
	createFormState,
	EMPTY_FORM,
	formatInputValue,
	parseInputValue,
	setPlanningTimingMode,
	type CreateItemDraft,
	type ItemTypeValue,
	type PlanningFormState,
	type PlanningTimingMode
} from "@solenne/planning";
import clsx from "clsx";
import { type RefObject, useEffect, useState } from "react";
import {
	Dimensions,
	Pressable,
	ScrollView,
	Switch,
	Text,
	View
} from "react-native";
import type { Id } from "@convex/_generated/dataModel";

import { api } from "@/convex/api";
import { Button, Input, Sheet, Textarea } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import {
	mixColor,
	solenneColors
} from "@/design/tokens";

import { DateTimeField } from "./DateTimeField";

const ITEM_TYPES: Array<{ value: ItemTypeValue; label: string; color: string }> = [
	{ value: "task", label: "Task", color: solenneColors.typeTask },
	{ value: "event", label: "Event", color: solenneColors.typeEvent },
	{ value: "deadline", label: "Deadline", color: solenneColors.typeDeadline },
	{ value: "payment", label: "Payment", color: solenneColors.typePayment },
	{ value: "form", label: "Form", color: solenneColors.typeForm },
	{ value: "pickup", label: "Pickup", color: solenneColors.typePickup },
	{ value: "bring", label: "Bring", color: solenneColors.typeBring },
	{ value: "other", label: "Other", color: solenneColors.stone }
];

const TIMING_OPTIONS: Array<{ value: PlanningTimingMode; label: string }> = [
	{ value: "none", label: "No date" },
	{ value: "start", label: "Starts" },
	{ value: "range", label: "Starts & ends" },
	{ value: "due", label: "Due" }
];

const SCREEN_HEIGHT = Dimensions.get("window").height;

const defaultDate = () => {
	const d = new Date();
	d.setHours(9, 0, 0, 0);
	return d;
};

const firstInitial = (name: string) =>
	name.trim().split(/\s+/)[0]?.[0]?.toUpperCase() ?? "?";

type MobilePlanningFormState = PlanningFormState<Id<"users">>;
export type CreateTaskSheetSource = "inbox" | "calendar";
export type CreateTaskSheetCandidate = {
	_id: Id<"extractionCandidates">;
	actionability: MobilePlanningFormState["actionability"];
	itemType: MobilePlanningFormState["itemType"];
	title: string;
	summary?: string;
	location?: string;
	confidenceScore?: number;
	evidenceText?: string;
	allDay?: boolean;
	startAt?: number;
	endAt?: number;
	dueAt?: number;
};
type CreateTaskSheetCreateRequest = {
	mode: "create";
	source: CreateTaskSheetSource;
	initialValues?: CreateItemDraft<Id<"users">>;
	requestId: number;
};

type CreateTaskSheetItemRequest = {
	mode: "item";
	source: CreateTaskSheetSource;
	itemId: Id<"items">;
	requestId: number;
};

type CreateTaskSheetCandidateRequest = {
	mode: "candidate";
	source: CreateTaskSheetSource;
	candidate: CreateTaskSheetCandidate;
	requestId: number;
};

export type CreateTaskSheetRequest =
	| CreateTaskSheetCreateRequest
	| CreateTaskSheetItemRequest
	| CreateTaskSheetCandidateRequest;

type ItemDetail = FunctionReturnType<typeof api.items.getById>;

const createEmptyForm = (): MobilePlanningFormState => ({
	title: EMPTY_FORM.title,
	summary: EMPTY_FORM.summary,
	location: EMPTY_FORM.location,
	itemType: EMPTY_FORM.itemType,
	actionability: EMPTY_FORM.actionability,
	ownerUserId: "",
	timingMode: EMPTY_FORM.timingMode,
	allDay: EMPTY_FORM.allDay,
	startAt: EMPTY_FORM.startAt,
	endAt: EMPTY_FORM.endAt,
	dueAt: EMPTY_FORM.dueAt
});

const createFormFromDraft = (
	draft: CreateItemDraft<Id<"users">> | undefined
): MobilePlanningFormState => {
	if (!draft) return createEmptyForm();
	return createFormState<Id<"users">>({
		title: draft.title ?? "",
		summary: draft.summary,
		location: draft.location,
		itemType: draft.itemType ?? "task",
		actionability: draft.actionability ?? "action",
		ownerUserId: draft.ownerUserId,
		allDay: draft.allDay,
		startAt: draft.startAt,
		endAt: draft.endAt,
		dueAt: draft.dueAt
	});
};

const createFormFromItem = (item: NonNullable<ItemDetail>): MobilePlanningFormState =>
	createFormState<Id<"users">>({
		title: item.title,
		summary: item.summary,
		location: item.location,
		itemType: item.type,
		actionability: item.actionability,
		ownerUserId: item.ownerUserId,
		allDay: item.allDay,
		startAt: item.startAt,
		endAt: item.endAt,
		dueAt: item.dueAt
	});

const createFormFromCandidate = (
	candidate: CreateTaskSheetCandidate
): MobilePlanningFormState =>
	createFormState<Id<"users">>({
		title: candidate.title,
		summary: candidate.summary,
		location: candidate.location,
		itemType: candidate.itemType,
		actionability: candidate.actionability,
		allDay: candidate.allDay,
		startAt: candidate.startAt,
		endAt: candidate.endAt,
		dueAt: candidate.dueAt
	});

const valueToDate = (value: string, allDay: boolean) => {
	const timestamp = parseInputValue(value, allDay);
	return timestamp === null ? defaultDate() : new Date(timestamp);
};

const replaceDatePart = (currentValue: string, allDay: boolean, date: Date) => {
	const current = valueToDate(currentValue, allDay);
	current.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
	current.setSeconds(0, 0);
	return formatInputValue(current.getTime(), allDay);
};

const replaceTimePart = (currentValue: string, allDay: boolean, time: Date) => {
	const current = valueToDate(currentValue, allDay);
	current.setHours(time.getHours(), time.getMinutes(), 0, 0);
	return formatInputValue(current.getTime(), allDay);
};

type CreateTaskSheetProps = {
	sheetRef: RefObject<SheetRef | null>;
	request: CreateTaskSheetRequest;
};

export const CreateTaskSheet = ({ sheetRef, request }: CreateTaskSheetProps) => {
	const household = useQuery(api.households.getCurrentHousehold);
	const item = useQuery(
		api.items.getById,
		request.mode === "item" ? { itemId: request.itemId } : "skip"
	);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip"
	);
	const createItem = useMutation(api.items.create);
	const updateItem = useMutation(api.items.update);
	const updateCandidate = useMutation(api.ingestion.updateCandidate);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);

	const [form, setForm] = useState<MobilePlanningFormState>(() =>
		request.mode === "create"
			? createFormFromDraft(request.initialValues)
			: request.mode === "candidate"
				? createFormFromCandidate(request.candidate)
			: createEmptyForm()
	);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (request.mode !== "create") return;
		setForm(createFormFromDraft(request.initialValues));
		setError(null);
	}, [request]);

	useEffect(() => {
		if (request.mode !== "item" || !item) return;
		setForm(createFormFromItem(item));
		setError(null);
	}, [item, request.mode, request.requestId]);

	useEffect(() => {
		if (request.mode !== "item" || item !== null) return;
		setError("This item is no longer available.");
	}, [item, request.mode]);

	useEffect(() => {
		if (request.mode !== "candidate") return;
		setForm(createFormFromCandidate(request.candidate));
		setError(null);
	}, [request]);

	const resetForm = () => {
		setForm(createEmptyForm());
		setError(null);
	};

	const updateField = <K extends keyof MobilePlanningFormState>(
		key: K,
		value: MobilePlanningFormState[K]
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
				dueAt: formatInputValue(dueAt ?? undefined, checked)
			};
		});
	};

	const handleSave = async () => {
		if (request.mode === "create" && !household) return;
		if (request.mode === "item" && item === undefined) return;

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
					dueAt: payload.dueAt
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
					dueAt: payload.dueAt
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
					dueAt: payload.dueAt
				});
				resetForm();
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
				dueAt: payload.dueAt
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
	const isItemLoading = request.mode === "item" && item === undefined;
	const showAssignee = members !== undefined && members.length >= 2;
	const hasTiming = form.timingMode !== "none";
	const startValue = valueToDate(form.startAt, form.allDay);
	const endValue = valueToDate(form.endAt, form.allDay);
	const dueValue = valueToDate(form.dueAt, form.allDay);

	return (
		<Sheet
			ref={sheetRef}
			onDismiss={resetForm}
			title={isCandidate ? "Review item" : isEditing ? "Edit item" : "New item"}
		>
			{isItemLoading ? (
				<Text className="text-espresso-50 font-body-medium text-[13px] leading-[18px]">
					Loading item...
				</Text>
			) : null}

			<Input
				autoFocus={!isEditing}
				editable={!isItemLoading}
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
															borderColor: mixColor(color, 0.42, "#ffffff")
														}
													: { backgroundColor: solenneColors.oatLight, borderColor: solenneColors.oatLight }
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
									{ value: "fyi", label: "FYI" }
								] as const
							).map(({ value, label }) => {
								const selected = form.actionability === value;
								return (
									<Pressable
										key={value}
										className={clsx(
											"rounded-full border px-3 py-[6px]",
											selected ? "bg-sage border-sage" : "bg-oat-light border-oat-light"
										)}
										onPress={() => updateField("actionability", value)}
									>
										<Text
											className={clsx(
												"font-body-medium text-[13px]",
												selected ? "text-surface" : "text-espresso-50"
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
											selected ? "bg-sage border-sage" : "bg-oat-light border-oat-light"
										)}
										onPress={() => handleTimingModeChange(value)}
									>
										<Text
											className={clsx(
												"font-body-medium text-[13px]",
												selected ? "text-surface" : "text-espresso-50"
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
									replaceDatePart(form.startAt, form.allDay, date)
								)
							}
							onTimeChange={(time) =>
								updateField(
									"startAt",
									replaceTimePart(form.startAt, form.allDay, time)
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
									replaceDatePart(form.endAt, form.allDay, date)
								)
							}
							onTimeChange={(time) =>
								updateField(
									"endAt",
									replaceTimePart(form.endAt, form.allDay, time)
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
									replaceDatePart(form.dueAt, form.allDay, date)
								)
							}
							onTimeChange={(time) =>
								updateField(
									"dueAt",
									replaceTimePart(form.dueAt, form.allDay, time)
								)
							}
						/>
					) : null}

					{hasTiming ? (
						<View className="items-center flex-row justify-between">
							<Text className="text-espresso-75 font-body text-[15px]">All-day</Text>
							<Switch
								value={form.allDay}
								onValueChange={handleAllDayChange}
								trackColor={{
									true: solenneColors.sage,
									false: solenneColors.oat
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
										!form.ownerUserId ? "bg-sage border-sage" : "bg-oat-light border-oat-light"
									)}
									onPress={() => updateField("ownerUserId", "")}
								>
									<Text
										className={clsx(
											"font-body-medium text-[13px]",
											!form.ownerUserId ? "text-surface" : "text-espresso-50"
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
												selected ? "bg-sage border-sage" : "bg-oat-light border-oat-light"
											)}
											onPress={() => updateField("ownerUserId", user._id)}
										>
											<View
												className={clsx(
													"items-center rounded-full h-4 w-4 justify-center",
													selected ? "bg-sage-dark" : "bg-stone"
												)}
											>
												<Text className="text-surface font-body-bold text-[9px] leading-[12px]">
													{firstInitial(user.name ?? user.email ?? "")}
												</Text>
											</View>
											<Text
												className={clsx(
													"font-body-medium text-[13px]",
													selected ? "text-surface" : "text-espresso-50"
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
									{Math.round(request.candidate.confidenceScore * 100)}% confidence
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
				<Text className="text-[#a14545] font-body text-[13px] leading-[18px]">{error}</Text>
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
					disabled={isEditing ? isItemLoading || item === null : !household}
					isLoading={isSaving}
					onPress={() => {
						void handleSave();
					}}
				>
					{isEditing ? "Save changes" : "Create item"}
				</Button>
			)}
		</Sheet>
	);
};
