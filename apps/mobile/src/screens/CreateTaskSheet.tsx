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
import { type RefObject, useEffect, useState } from "react";
import {
	Dimensions,
	Pressable,
	ScrollView,
	StyleSheet,
	Switch,
	Text,
	View
} from "react-native";
import type { Id } from "@convex/_generated/dataModel";

import { api } from "@/convex/api";
import {
	Button,
	Input,
	NativeDateTimePicker,
	Sheet,
	Textarea
} from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { fontFamilies } from "@/design/fonts";
import {
	mixColor,
	solenneColors,
	solenneRadii,
	solenneSpacing
} from "@/design/tokens";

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

export type CreateTaskSheetRequest =
	| CreateTaskSheetCreateRequest
	| CreateTaskSheetItemRequest;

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

type DateTimeFieldProps = {
	label: string;
	dateValue: Date;
	timeValue: Date;
	allDay: boolean;
	onDateChange: (d: Date) => void;
	onTimeChange: (d: Date) => void;
};

const DateTimeField = ({
	label,
	dateValue,
	timeValue,
	allDay,
	onDateChange,
	onTimeChange
}: DateTimeFieldProps) => (
	<View style={fieldStyles.root}>
		<Text style={fieldStyles.label}>{label}</Text>
		<View style={fieldStyles.row}>
			<View style={fieldStyles.cell}>
				<NativeDateTimePicker
					mode="date"
					value={dateValue}
					onValueChange={onDateChange}
				/>
			</View>
			{!allDay ? (
				<View style={fieldStyles.cell}>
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

const fieldStyles = StyleSheet.create({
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

	const [form, setForm] = useState<MobilePlanningFormState>(() =>
		request.mode === "create"
			? createFormFromDraft(request.initialValues)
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

	const isEditing = request.mode === "item";
	const isItemLoading = request.mode === "item" && item === undefined;
	const showAssignee = members !== undefined && members.length >= 2;
	const hasTiming = form.timingMode !== "none";
	const startValue = valueToDate(form.startAt, form.allDay);
	const endValue = valueToDate(form.endAt, form.allDay);
	const dueValue = valueToDate(form.dueAt, form.allDay);

	return (
		<Sheet ref={sheetRef} onDismiss={resetForm} title={isEditing ? "Edit item" : "New item"}>
			{isItemLoading ? <Text style={styles.loading}>Loading item...</Text> : null}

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
				style={styles.scroll}
			>
				<View style={styles.fields}>
					<View style={styles.section}>
						<Text style={styles.sectionLabel}>Type</Text>
						<ScrollView
							horizontal
							showsHorizontalScrollIndicator={false}
							style={styles.chipScroll}
						>
							<View style={styles.chipRow}>
								{ITEM_TYPES.map(({ value, label, color }) => {
									const selected = form.itemType === value;
									return (
										<Pressable
											key={value}
											style={[
												styles.chip,
												selected
													? {
															backgroundColor: mixColor(color, 0.26, "#ffffff"),
															borderColor: mixColor(color, 0.42, "#ffffff")
														}
													: styles.chipUnselected
											]}
											onPress={() => updateField("itemType", value)}
										>
											<Text
												style={[
													styles.chipText,
													selected
														? { color: mixColor(color, 0.74, "#000000") }
														: styles.chipTextUnselected
												]}
											>
												{label}
											</Text>
										</Pressable>
									);
								})}
							</View>
						</ScrollView>
					</View>

					<View style={styles.section}>
						<Text style={styles.sectionLabel}>Category</Text>
						<View style={styles.chipRow}>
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
										style={[
											styles.chip,
											selected ? styles.chipSelected : styles.chipUnselected
										]}
										onPress={() => updateField("actionability", value)}
									>
										<Text
											style={[
												styles.chipText,
												selected ? styles.chipTextSelected : styles.chipTextUnselected
											]}
										>
											{label}
										</Text>
									</Pressable>
								);
							})}
						</View>
					</View>

					<View style={styles.section}>
						<Text style={styles.sectionLabel}>Timing</Text>
						<View style={styles.chipRow}>
							{TIMING_OPTIONS.map(({ value, label }) => {
								const selected = form.timingMode === value;
								return (
									<Pressable
										key={value}
										style={[
											styles.chip,
											selected ? styles.chipSelected : styles.chipUnselected
										]}
										onPress={() => handleTimingModeChange(value)}
									>
										<Text
											style={[
												styles.chipText,
												selected ? styles.chipTextSelected : styles.chipTextUnselected
											]}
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
						<View style={styles.allDayRow}>
							<Text style={styles.allDayLabel}>All-day</Text>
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
						<View style={styles.section}>
							<Text style={styles.sectionLabel}>Assignee</Text>
							<View style={styles.chipRow}>
								<Pressable
									style={[
										styles.chip,
										!form.ownerUserId
											? styles.chipSelected
											: styles.chipUnselected
									]}
									onPress={() => updateField("ownerUserId", "")}
								>
									<Text
										style={[
											styles.chipText,
											!form.ownerUserId
												? styles.chipTextSelected
												: styles.chipTextUnselected
										]}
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
											style={[
												styles.chip,
												styles.assigneeChip,
												selected ? styles.chipSelected : styles.chipUnselected
											]}
											onPress={() => updateField("ownerUserId", user._id)}
										>
											<View
												style={[
													styles.assigneeAvatar,
													selected
														? styles.assigneeAvatarSelected
														: styles.assigneeAvatarUnselected
												]}
											>
												<Text style={styles.assigneeInitial}>
													{firstInitial(user.name ?? user.email ?? "")}
												</Text>
											</View>
											<Text
												style={[
													styles.chipText,
													selected ? styles.chipTextSelected : styles.chipTextUnselected
												]}
											>
												{firstName}
											</Text>
										</Pressable>
									);
								})}
							</View>
						</View>
					) : null}

					<View style={styles.section}>
						<Text style={styles.sectionLabel}>Location</Text>
						<Input
							placeholder="Add a location"
							value={form.location}
							onChangeText={(text) => updateField("location", text)}
						/>
					</View>

					<View style={styles.section}>
						<Text style={styles.sectionLabel}>Notes</Text>
						<Textarea
							placeholder="Add notes or details"
							value={form.summary}
							onChangeText={(text) => updateField("summary", text)}
						/>
					</View>
				</View>
			</ScrollView>

			{error ? <Text style={styles.error}>{error}</Text> : null}

			<Button
				disabled={isEditing ? isItemLoading || item === null : !household}
				isLoading={isSaving}
				onPress={() => {
					void handleSave();
				}}
			>
				{isEditing ? "Save changes" : "Create item"}
			</Button>
		</Sheet>
	);
};

const styles = StyleSheet.create({
	scroll: {
		maxHeight: SCREEN_HEIGHT * 0.45
	},
	fields: {
		gap: solenneSpacing[4],
		paddingBottom: solenneSpacing[2]
	},
	section: {
		gap: solenneSpacing[2]
	},
	sectionLabel: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 10,
		letterSpacing: 1.4,
		textTransform: "uppercase"
	},
	chipScroll: {
		marginHorizontal: -solenneSpacing[1]
	},
	chipRow: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: solenneSpacing[1] + 2
	},
	chip: {
		borderRadius: solenneRadii.full,
		borderWidth: 1,
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: 6
	},
	chipSelected: {
		backgroundColor: solenneColors.sage,
		borderColor: solenneColors.sage
	},
	chipUnselected: {
		backgroundColor: solenneColors.oatLight,
		borderColor: solenneColors.oatLight
	},
	chipText: {
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 13
	},
	chipTextSelected: {
		color: solenneColors.surface
	},
	chipTextUnselected: {
		color: solenneColors.espresso50
	},
	assigneeChip: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[1] + 2
	},
	assigneeAvatar: {
		alignItems: "center",
		borderRadius: solenneRadii.full,
		height: 16,
		justifyContent: "center",
		width: 16
	},
	assigneeAvatarSelected: {
		backgroundColor: solenneColors.sageDark
	},
	assigneeAvatarUnselected: {
		backgroundColor: solenneColors.stone
	},
	assigneeInitial: {
		color: solenneColors.surface,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 9,
		lineHeight: 12
	},
	allDayRow: {
		alignItems: "center",
		flexDirection: "row",
		justifyContent: "space-between"
	},
	allDayLabel: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 15
	},
	error: {
		color: solenneColors.typeDeadline,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	},
	loading: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 13,
		lineHeight: 18
	}
});
