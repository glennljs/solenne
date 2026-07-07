import {
	RECURRENCE_END_MODE_OPTIONS,
	RECURRENCE_FREQUENCY_OPTIONS,
	RECURRENCE_WEEKDAY_OPTIONS,
} from "@solenne/planning";
import { DatePicker } from "@solenne/ui";
import { Repeat } from "lucide-react";
import type { PlanningFormState } from "./planningItemDrawerShared";

const SECTION_LABEL_CLASS =
	"mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sage";

const PILL_CLASS = (selected: boolean) =>
	`cursor-pointer rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
		selected
			? "bg-sage text-white"
			: "bg-oat-light text-espresso-50 hover:text-espresso"
	}`;

const FREQUENCY_UNIT_LABELS: Record<string, string> = {
	daily: "days",
	weekly: "weeks",
	monthly: "months",
	yearly: "years",
};

interface RecurrenceFieldsProps {
	form: PlanningFormState;
	onFieldChange: <K extends keyof PlanningFormState>(
		key: K,
		value: PlanningFormState[K],
	) => void;
	onInteraction: () => void;
	fieldErrors?: {
		recurrenceInterval?: string | null;
		recurrenceUntil?: string | null;
		recurrenceCount?: string | null;
	};
}

export const RecurrenceFields = ({
	form,
	onFieldChange,
	onInteraction,
	fieldErrors,
}: RecurrenceFieldsProps) => {
	const repeats = form.recurrenceFrequency !== "";
	const untilValue = form.recurrenceUntil
		? new Date(`${form.recurrenceUntil}T00:00`).getTime()
		: undefined;
	const errorFor = (field: keyof NonNullable<typeof fieldErrors>) => {
		const error = fieldErrors?.[field] ?? null;
		return error ? (
			<p role="alert" className="mt-1 text-xs text-type-deadline">
				{error}
			</p>
		) : null;
	};
	const toggleWeekday = (weekday: number) => {
		const next = form.recurrenceWeekdays.includes(weekday)
			? form.recurrenceWeekdays.filter((value) => value !== weekday)
			: [...form.recurrenceWeekdays, weekday];
		onFieldChange("recurrenceWeekdays", next);
		onInteraction();
	};

	return (
		<>
			<section>
				<span className={SECTION_LABEL_CLASS}>
					<Repeat className="h-3 w-3" />
					Repeats
				</span>
				<div className="flex flex-wrap gap-1.5">
					{RECURRENCE_FREQUENCY_OPTIONS.map((option) => (
						<button
							key={option.value || "never"}
							type="button"
							onClick={() => {
								onFieldChange("recurrenceFrequency", option.value);
								onInteraction();
							}}
							className={PILL_CLASS(form.recurrenceFrequency === option.value)}
						>
							{option.label}
						</button>
					))}
				</div>
			</section>

			{repeats ? (
				<section>
					<label
						htmlFor="planning-item-recurrenceInterval"
						className={SECTION_LABEL_CLASS}
					>
						Every
					</label>
					<div className="flex items-center gap-2">
						<input
							id="planning-item-recurrenceInterval"
							type="number"
							min={1}
							max={99}
							value={form.recurrenceInterval}
							onChange={(event) => {
								onFieldChange("recurrenceInterval", event.target.value);
								onInteraction();
							}}
							placeholder="1"
							className="w-20 rounded-lg border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors placeholder:text-stone focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
						/>
						<span className="text-xs text-espresso-50">
							{FREQUENCY_UNIT_LABELS[form.recurrenceFrequency] ?? ""}
						</span>
					</div>
					{errorFor("recurrenceInterval")}
				</section>
			) : null}

			{repeats && form.recurrenceFrequency === "weekly" ? (
				<section>
					<span className={SECTION_LABEL_CLASS}>On days</span>
					<div className="flex flex-wrap gap-1.5">
						{RECURRENCE_WEEKDAY_OPTIONS.map((option) => (
							<button
								key={option.value}
								type="button"
								onClick={() => toggleWeekday(option.value)}
								className={PILL_CLASS(
									form.recurrenceWeekdays.includes(option.value),
								)}
							>
								{option.label}
							</button>
						))}
					</div>
				</section>
			) : null}

			{repeats ? (
				<section>
					<span className={SECTION_LABEL_CLASS}>Ends</span>
					<div className="flex flex-wrap gap-1.5">
						{RECURRENCE_END_MODE_OPTIONS.map((option) => (
							<button
								key={option.value}
								type="button"
								onClick={() => {
									onFieldChange("recurrenceEndMode", option.value);
									onInteraction();
								}}
								className={PILL_CLASS(form.recurrenceEndMode === option.value)}
							>
								{option.label}
							</button>
						))}
					</div>
					{form.recurrenceEndMode === "onDate" ? (
						<div className="mt-2">
							<DatePicker
								id="planning-item-recurrenceUntil"
								mode="date"
								value={untilValue}
								onChange={(nextValue) => {
									onFieldChange(
										"recurrenceUntil",
										nextValue === undefined
											? ""
											: new Date(nextValue).toLocaleDateString("en-CA"),
									);
									onInteraction();
								}}
								placeholder="Pick an end date"
							/>
							{errorFor("recurrenceUntil")}
						</div>
					) : null}
					{form.recurrenceEndMode === "afterCount" ? (
						<div className="mt-2 flex items-center gap-2">
							<input
								id="planning-item-recurrenceCount"
								type="number"
								min={1}
								max={730}
								value={form.recurrenceCount}
								onChange={(event) => {
									onFieldChange("recurrenceCount", event.target.value);
									onInteraction();
								}}
								placeholder="10"
								className="w-20 rounded-lg border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors placeholder:text-stone focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
							/>
							<span className="text-xs text-espresso-50">times</span>
						</div>
					) : null}
					{form.recurrenceEndMode === "afterCount"
						? errorFor("recurrenceCount")
						: null}
				</section>
			) : null}
		</>
	);
};
