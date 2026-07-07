import { DatePicker } from "@solenne/ui";
import {
	Calendar,
	FileText,
	MapPin,
	Smile,
	Sparkles,
	Tag,
	User,
} from "lucide-react";
import { getItemTypeChoiceStyles } from "@/lib/itemTypeConfig";
import { kidFirstName, useKidTags } from "@/lib/kidTags";
import type { HouseholdMemberOption } from "./PlanningItemDetailPanel.shared";
import {
	ACTIONABILITY_OPTIONS,
	formatInputValue,
	ITEM_TYPE_OPTIONS,
	type PlanningFormState,
	type PlanningTimingMode,
	parseInputValue,
} from "./planningItemDrawerShared";
import { RecurrenceFields } from "./RecurrenceFields";

const SECTION_LABEL_CLASS =
	"mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sage";

const TIMING_OPTIONS: Array<{
	value: PlanningTimingMode;
	label: string;
}> = [
	{ value: "none", label: "No date" },
	{ value: "start", label: "Starts" },
	{ value: "range", label: "Starts & ends" },
	{ value: "due", label: "Due" },
];

interface PlanningItemFormFieldsProps {
	form: PlanningFormState;
	showAssignee: boolean;
	// Email candidates cannot repeat, so the drawer hides recurrence there.
	showRecurrence?: boolean;
	householdMembers: HouseholdMemberOption[];
	onFieldChange: <K extends keyof PlanningFormState>(
		key: K,
		value: PlanningFormState[K],
	) => void;
	onAllDayChange: (checked: boolean) => void;
	onTimingModeChange: (timingMode: PlanningTimingMode) => void;
	onInteraction: () => void;
	fieldErrors?: {
		startAt?: string | null;
		endAt?: string | null;
		dueAt?: string | null;
		recurrenceInterval?: string | null;
		recurrenceUntil?: string | null;
		recurrenceCount?: string | null;
	};
}

export const PlanningItemFormFields = ({
	form,
	showAssignee,
	showRecurrence = false,
	householdMembers,
	onFieldChange,
	onAllDayChange,
	onTimingModeChange,
	onInteraction,
	fieldErrors,
}: PlanningItemFormFieldsProps) => {
	const { kids, kidById } = useKidTags();
	// Picker options: active kids, plus the currently tagged kid when archived
	// so an existing tag still renders and survives an unrelated edit.
	const taggedKid = form.kidId ? kidById.get(form.kidId) : undefined;
	const pickableKids = taggedKid?.archived ? [...kids, taggedKid] : kids;
	const hasTiming = form.timingMode !== "none";
	const startValue = parseInputValue(form.startAt, form.allDay) ?? undefined;
	const endValue = parseInputValue(form.endAt, form.allDay) ?? undefined;
	const dueValue = parseInputValue(form.dueAt, form.allDay) ?? undefined;

	const renderDatePicker = (
		field: "startAt" | "endAt" | "dueAt",
		label: string,
		value: number | undefined,
	) => {
		const error = fieldErrors?.[field] ?? null;
		return (
			<section>
				<label
					htmlFor={`planning-item-${field}`}
					className={SECTION_LABEL_CLASS}
				>
					<Calendar className="h-3 w-3" />
					{label}
				</label>
				<DatePicker
					id={`planning-item-${field}`}
					mode={form.allDay ? "date" : "datetime"}
					value={value}
					onChange={(nextValue) => {
						onFieldChange(
							field,
							nextValue === undefined
								? ""
								: formatInputValue(nextValue, form.allDay),
						);
						onInteraction();
					}}
					placeholder={form.allDay ? "Pick a date" : "Pick a date and time"}
				/>
				{error ? (
					<p role="alert" className="mt-1 text-xs text-type-deadline">
						{error}
					</p>
				) : null}
			</section>
		);
	};

	return (
		<>
			<section>
				<span className={SECTION_LABEL_CLASS}>
					<Tag className="h-3 w-3" />
					Type
				</span>
				<div className="flex flex-wrap gap-1.5">
					{ITEM_TYPE_OPTIONS.map((option) => (
						<button
							key={option.value}
							type="button"
							onClick={() => {
								onFieldChange("itemType", option.value);
								onInteraction();
							}}
							className="cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
							style={getItemTypeChoiceStyles(
								form.itemType === option.value,
								option.value,
							)}
						>
							{option.label}
						</button>
					))}
				</div>
			</section>

			<section>
				<span className={SECTION_LABEL_CLASS}>
					<Sparkles className="h-3 w-3" />
					Category
				</span>
				<div className="flex flex-wrap gap-1.5">
					{ACTIONABILITY_OPTIONS.map((option) => {
						const selected = form.actionability === option.value;
						return (
							<button
								key={option.value}
								type="button"
								onClick={() => {
									onFieldChange("actionability", option.value);
									onInteraction();
								}}
								className={`cursor-pointer rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
									selected
										? "bg-sage text-white"
										: "bg-oat-light text-espresso-50 hover:text-espresso"
								}`}
							>
								{option.label}
							</button>
						);
					})}
				</div>
			</section>

			<section>
				<span className={SECTION_LABEL_CLASS}>
					<Calendar className="h-3 w-3" />
					Timing
				</span>
				<div className="flex flex-wrap gap-1.5">
					{TIMING_OPTIONS.map((option) => {
						const selected = form.timingMode === option.value;
						return (
							<button
								key={option.value}
								type="button"
								onClick={() => {
									onTimingModeChange(option.value);
									onInteraction();
								}}
								className={`cursor-pointer rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
									selected
										? "bg-sage text-white"
										: "bg-oat-light text-espresso-50 hover:text-espresso"
								}`}
							>
								{option.label}
							</button>
						);
					})}
				</div>
			</section>

			{form.timingMode === "start" || form.timingMode === "range"
				? renderDatePicker("startAt", "Start", startValue)
				: null}

			{form.timingMode === "range"
				? renderDatePicker("endAt", form.allDay ? "Ends on" : "End", endValue)
				: null}

			{form.timingMode === "due"
				? renderDatePicker("dueAt", "Due", dueValue)
				: null}

			{hasTiming ? (
				<section>
					<label className="flex cursor-pointer items-center gap-2 text-xs text-espresso-50">
						<input
							type="checkbox"
							checked={form.allDay}
							onChange={(event) => {
								onAllDayChange(event.target.checked);
								onInteraction();
							}}
							className="h-3.5 w-3.5 cursor-pointer accent-sage"
						/>
						All-day
					</label>
				</section>
			) : null}

			{showRecurrence && hasTiming ? (
				<RecurrenceFields
					form={form}
					onFieldChange={onFieldChange}
					onInteraction={onInteraction}
					fieldErrors={fieldErrors}
				/>
			) : null}

			{showAssignee ? (
				<section>
					<span className={SECTION_LABEL_CLASS}>
						<User className="h-3 w-3" />
						Assignee
					</span>
					<div className="flex flex-wrap gap-1.5">
						<button
							type="button"
							onClick={() => {
								onFieldChange("ownerUserId", "");
								onInteraction();
							}}
							className={`flex cursor-pointer items-center gap-1.5 rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
								!form.ownerUserId
									? "bg-sage text-white"
									: "bg-oat-light text-espresso-50 hover:text-espresso"
							}`}
						>
							Unassigned
						</button>
						{householdMembers.map((member) => {
							const firstName = member.name.split(" ")[0] ?? member.name;
							return (
								<button
									key={member.userId}
									type="button"
									onClick={() => {
										onFieldChange("ownerUserId", member.userId);
										onInteraction();
									}}
									className={`flex cursor-pointer items-center gap-1.5 rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
										form.ownerUserId === member.userId
											? "bg-sage text-white"
											: "bg-oat-light text-espresso-50 hover:text-espresso"
									}`}
								>
									<span
										className={`flex h-4 w-4 items-center justify-center rounded-full text-xs leading-none text-white ${member.colorClass}`}
									>
										{member.initials[0]}
									</span>
									{firstName}
								</button>
							);
						})}
					</div>
				</section>
			) : null}

			{pickableKids.length > 0 ? (
				<section>
					<span className={SECTION_LABEL_CLASS}>
						<Smile className="h-3 w-3" />
						Kid
					</span>
					<div className="flex flex-wrap gap-1.5">
						<button
							type="button"
							onClick={() => {
								onFieldChange("kidId", "");
								onInteraction();
							}}
							className={`cursor-pointer rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
								!form.kidId
									? "bg-sage text-white"
									: "bg-oat-light text-espresso-50 hover:text-espresso"
							}`}
						>
							No kid
						</button>
						{pickableKids.map((kid) => {
							const selected = form.kidId === kid._id;
							return (
								<button
									key={kid._id}
									type="button"
									onClick={() => {
										onFieldChange("kidId", kid._id);
										onInteraction();
									}}
									className={`flex cursor-pointer items-center gap-1.5 rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
										selected
											? ""
											: "bg-oat-light text-espresso-50 hover:text-espresso"
									}`}
									style={
										selected
											? {
													backgroundColor: `color-mix(in srgb, ${kid.colorHex} 18%, white)`,
													color: `color-mix(in srgb, ${kid.colorHex} 74%, black)`,
												}
											: undefined
									}
								>
									<span
										aria-hidden="true"
										className="h-1.5 w-1.5 rounded-full"
										style={{ backgroundColor: kid.colorHex }}
									/>
									{kidFirstName(kid.name)}
								</button>
							);
						})}
					</div>
				</section>
			) : null}

			<section>
				<label htmlFor="planning-item-location" className={SECTION_LABEL_CLASS}>
					<MapPin className="h-3 w-3" />
					Location
				</label>
				<input
					id="planning-item-location"
					type="text"
					value={form.location}
					onChange={(event) => {
						onFieldChange("location", event.target.value);
						onInteraction();
					}}
					placeholder="Add a location..."
					className="w-full rounded-lg border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors placeholder:text-stone focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
				/>
			</section>

			<section>
				<label htmlFor="planning-item-summary" className={SECTION_LABEL_CLASS}>
					<FileText className="h-3 w-3" />
					Notes
				</label>
				<textarea
					id="planning-item-summary"
					value={form.summary}
					onChange={(event) => {
						onFieldChange("summary", event.target.value);
						onInteraction();
					}}
					placeholder="Add notes or details..."
					rows={3}
					className="w-full resize-none rounded-lg border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors placeholder:text-stone focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
				/>
			</section>
		</>
	);
};
