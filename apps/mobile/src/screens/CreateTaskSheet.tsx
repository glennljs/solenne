import { useMutation, useQuery } from "convex/react";
import {
	buildEditablePlanningPayload,
	formatInputValue,
	type ItemTypeValue,
	type PlanningFormState,
	type PlanningTimingMode
} from "@solenne/planning";
import { type RefObject, useState } from "react";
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

type Actionability = "action" | "fyi";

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

const combineDateAndTime = (date: Date, time: Date): number => {
	const result = new Date(date);
	result.setHours(time.getHours(), time.getMinutes(), 0, 0);
	return result.getTime();
};

const startOfDay = (date: Date): number => {
	const result = new Date(date);
	result.setHours(0, 0, 0, 0);
	return result.getTime();
};

const firstInitial = (name: string) =>
	name.trim().split(/\s+/)[0]?.[0]?.toUpperCase() ?? "?";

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
};

export const CreateTaskSheet = ({ sheetRef }: CreateTaskSheetProps) => {
	const household = useQuery(api.households.getCurrentHousehold);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip"
	);
	const createItem = useMutation(api.items.create);

	const [title, setTitle] = useState("");
	const [itemType, setItemType] = useState<ItemTypeValue>("task");
	const [actionability, setActionability] = useState<Actionability>("action");
	const [timingMode, setTimingMode] = useState<PlanningTimingMode>("none");
	const [allDay, setAllDay] = useState(false);
	const [startDate, setStartDate] = useState(defaultDate);
	const [startTime, setStartTime] = useState(defaultDate);
	const [endDate, setEndDate] = useState(defaultDate);
	const [endTime, setEndTime] = useState(defaultDate);
	const [dueDate, setDueDate] = useState(defaultDate);
	const [dueTime, setDueTime] = useState(defaultDate);
	const [ownerUserId, setOwnerUserId] = useState<Id<"users"> | "">("");
	const [location, setLocation] = useState("");
	const [summary, setSummary] = useState("");
	const [isCreating, setIsCreating] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const resetForm = () => {
		setTitle("");
		setItemType("task");
		setActionability("action");
		setTimingMode("none");
		setAllDay(false);
		setStartDate(defaultDate());
		setStartTime(defaultDate());
		setEndDate(defaultDate());
		setEndTime(defaultDate());
		setDueDate(defaultDate());
		setDueTime(defaultDate());
		setOwnerUserId("");
		setLocation("");
		setSummary("");
		setError(null);
	};

	const handleTimingModeChange = (mode: PlanningTimingMode) => {
		setTimingMode(mode);
		if (mode === "none") setAllDay(false);
	};

	const handleCreate = async () => {
		if (!household) return;

		const startAt =
			timingMode === "start" || timingMode === "range"
				? allDay
					? startOfDay(startDate)
					: combineDateAndTime(startDate, startTime)
				: null;
		const endAt =
			timingMode === "range"
				? allDay
					? startOfDay(endDate)
					: combineDateAndTime(endDate, endTime)
				: null;
		const dueAt =
			timingMode === "due"
				? allDay
					? startOfDay(dueDate)
					: combineDateAndTime(dueDate, dueTime)
				: null;
		const form: PlanningFormState<Id<"users">> = {
			title,
			summary,
			location,
			itemType,
			actionability,
			ownerUserId,
			timingMode,
			allDay,
			startAt: startAt === null ? "" : formatInputValue(startAt, allDay),
			endAt: endAt === null ? "" : formatInputValue(endAt, allDay),
			dueAt: dueAt === null ? "" : formatInputValue(dueAt, allDay)
		};

		try {
			const payload = buildEditablePlanningPayload(form);
			setIsCreating(true);
			setError(null);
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
			sheetRef.current?.dismiss();
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
		} finally {
			setIsCreating(false);
		}
	};

	const showAssignee = members !== undefined && members.length >= 2;
	const hasTiming = timingMode !== "none";

	return (
		<Sheet ref={sheetRef} onDismiss={resetForm} title="New item">
			<Input
				autoFocus
				placeholder="What needs to happen?"
				returnKeyType="done"
				value={title}
				onChangeText={(text) => {
					setTitle(text);
					if (error && text.trim()) setError(null);
				}}
				onSubmitEditing={handleCreate}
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
									const selected = itemType === value;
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
											onPress={() => setItemType(value)}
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
								const selected = actionability === value;
								return (
									<Pressable
										key={value}
										style={[
											styles.chip,
											selected ? styles.chipSelected : styles.chipUnselected
										]}
										onPress={() => setActionability(value)}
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
								const selected = timingMode === value;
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

					{timingMode === "start" || timingMode === "range" ? (
						<DateTimeField
							label="Start"
							dateValue={startDate}
							timeValue={startTime}
							allDay={allDay}
							onDateChange={setStartDate}
							onTimeChange={setStartTime}
						/>
					) : null}

					{timingMode === "range" ? (
						<DateTimeField
							label={allDay ? "Ends on" : "End"}
							dateValue={endDate}
							timeValue={endTime}
							allDay={allDay}
							onDateChange={setEndDate}
							onTimeChange={setEndTime}
						/>
					) : null}

					{timingMode === "due" ? (
						<DateTimeField
							label="Due"
							dateValue={dueDate}
							timeValue={dueTime}
							allDay={allDay}
							onDateChange={setDueDate}
							onTimeChange={setDueTime}
						/>
					) : null}

					{hasTiming ? (
						<View style={styles.allDayRow}>
							<Text style={styles.allDayLabel}>All-day</Text>
							<Switch
								value={allDay}
								onValueChange={setAllDay}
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
										!ownerUserId ? styles.chipSelected : styles.chipUnselected
									]}
									onPress={() => setOwnerUserId("")}
								>
									<Text
										style={[
											styles.chipText,
											!ownerUserId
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
									const selected = ownerUserId === user._id;
									return (
										<Pressable
											key={user._id}
											style={[
												styles.chip,
												styles.assigneeChip,
												selected ? styles.chipSelected : styles.chipUnselected
											]}
											onPress={() => setOwnerUserId(user._id)}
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
							value={location}
							onChangeText={setLocation}
						/>
					</View>

					<View style={styles.section}>
						<Text style={styles.sectionLabel}>Notes</Text>
						<Textarea
							placeholder="Add notes or details"
							value={summary}
							onChangeText={setSummary}
						/>
					</View>
				</View>
			</ScrollView>

			{error ? <Text style={styles.error}>{error}</Text> : null}

			<Button
				disabled={!household}
				isLoading={isCreating}
				onPress={() => {
					void handleCreate();
				}}
			>
				Create item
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
	}
});
