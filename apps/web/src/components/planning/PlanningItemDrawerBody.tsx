import {
	DatePicker,
	Input,
	Label,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Textarea,
} from "@solenne/ui";
import {
	ACTIONABILITY_OPTIONS,
	type DrawerRecord,
	formatInputValue,
	ITEM_TYPE_OPTIONS,
	type ItemTypeValue,
	type PlanningFormState,
	parseInputValue,
} from "./planningItemDrawerShared";

interface PlanningItemDrawerBodyProps {
	record: DrawerRecord | null;
	form: PlanningFormState;
	confidencePercent: number | null;
	actionError: string | null;
	saveMessage: string | null;
	onFieldChange: <K extends keyof PlanningFormState>(
		key: K,
		value: PlanningFormState[K],
	) => void;
	onAllDayChange: (checked: boolean) => void;
}

export const PlanningItemDrawerBody = ({
	record,
	form,
	confidencePercent,
	actionError,
	saveMessage,
	onFieldChange,
	onAllDayChange,
}: PlanningItemDrawerBodyProps) => {
	if (!record) return null;

	return (
		<div className="flex flex-col gap-6 pb-2">
			{confidencePercent !== null && (
				<div className="flex flex-col gap-1.5">
					<span className="font-body text-[11px] uppercase tracking-widest text-[var(--solenne-text-muted)]">
						Confidence
					</span>
					<div className="flex items-center gap-2.5">
						<div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--muted)]">
							<div
								className="h-full rounded-full"
								style={{
									width: `${confidencePercent}%`,
									background:
										confidencePercent >= 65
											? "var(--solenne-green)"
											: "var(--solenne-amber)",
								}}
							/>
						</div>
						<span className="font-mono text-[12px] font-semibold text-[var(--solenne-text-muted)]">
							{confidencePercent}%
						</span>
					</div>
				</div>
			)}

			<div className="grid gap-4">
				<div className="grid gap-1.5">
					<Label htmlFor="planning-item-title">Title</Label>
					<Input
						id="planning-item-title"
						value={form.title}
						onChange={(event) => onFieldChange("title", event.target.value)}
					/>
				</div>

				<div className="grid gap-1.5">
					<Label htmlFor="planning-item-summary">Description</Label>
					<Textarea
						id="planning-item-summary"
						value={form.summary}
						onChange={(event) => onFieldChange("summary", event.target.value)}
						rows={4}
					/>
				</div>

				<div className="grid gap-4 sm:grid-cols-2">
					<div className="grid gap-1.5">
						<Label htmlFor="planning-item-type">Type</Label>
						<Select
							value={form.itemType}
							onValueChange={(value) =>
								onFieldChange("itemType", value as ItemTypeValue)
							}
						>
							<SelectTrigger id="planning-item-type" className="w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{ITEM_TYPE_OPTIONS.map((option) => (
									<SelectItem key={option.value} value={option.value}>
										{option.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="grid gap-1.5">
						<Label htmlFor="planning-item-actionability">Category</Label>
						<Select
							value={form.actionability}
							onValueChange={(value) =>
								onFieldChange("actionability", value as "action" | "fyi")
							}
						>
							<SelectTrigger
								id="planning-item-actionability"
								className="w-full"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{ACTIONABILITY_OPTIONS.map((option) => (
									<SelectItem key={option.value} value={option.value}>
										{option.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				</div>

				<div className="grid gap-1.5">
					<Label htmlFor="planning-item-location">Location</Label>
					<Input
						id="planning-item-location"
						value={form.location}
						onChange={(event) => onFieldChange("location", event.target.value)}
					/>
				</div>

				<label className="flex items-center gap-2 text-sm text-[var(--on-surface)]">
					<input
						type="checkbox"
						checked={form.allDay}
						onChange={(event) => onAllDayChange(event.target.checked)}
					/>
					All-day item
				</label>

				<div className="grid gap-4 sm:grid-cols-2">
					<div className="grid gap-1.5">
						<Label htmlFor="planning-item-start">Start</Label>
						<DatePicker
							id="planning-item-start"
							mode={form.allDay ? "date" : "datetime"}
							value={parseInputValue(form.startAt, form.allDay) ?? undefined}
							onChange={(value) =>
								onFieldChange(
									"startAt",
									value === undefined
										? ""
										: formatInputValue(value, form.allDay),
								)
							}
						/>
					</div>

					<div className="grid gap-1.5">
						<Label htmlFor="planning-item-end">End</Label>
						<DatePicker
							id="planning-item-end"
							mode={form.allDay ? "date" : "datetime"}
							value={parseInputValue(form.endAt, form.allDay) ?? undefined}
							onChange={(value) =>
								onFieldChange(
									"endAt",
									value === undefined
										? ""
										: formatInputValue(value, form.allDay),
								)
							}
						/>
					</div>
				</div>

				<div className="grid gap-1.5">
					<Label htmlFor="planning-item-due">Due</Label>
					<DatePicker
						id="planning-item-due"
						mode={form.allDay ? "date" : "datetime"}
						value={parseInputValue(form.dueAt, form.allDay) ?? undefined}
						onChange={(value) =>
							onFieldChange(
								"dueAt",
								value === undefined ? "" : formatInputValue(value, form.allDay),
							)
						}
					/>
				</div>
			</div>

			{record.message && (
				<div className="flex flex-col gap-1.5">
					<span className="font-body text-[11px] uppercase tracking-widest text-[var(--solenne-text-muted)]">
						Source message
					</span>
					<div className="rounded-lg bg-[var(--surface-container-low)] p-4">
						{record.message.subject && (
							<p className="text-sm font-semibold text-[var(--on-surface)]">
								{record.message.subject}
							</p>
						)}
						<div className="mt-2 flex flex-col gap-0.5 text-[11px] font-mono text-[var(--solenne-text-muted)]">
							{record.message.fromName && (
								<span>
									From: {record.message.fromName}
									{record.message.fromAddress &&
										` <${record.message.fromAddress}>`}
								</span>
							)}
							<span>
								{new Date(record.message.receivedAt).toLocaleString("en-US", {
									weekday: "short",
									month: "short",
									day: "numeric",
									hour: "numeric",
									minute: "2-digit",
								})}
							</span>
						</div>
						{record.message.snippet && (
							<p className="mt-3 text-xs leading-relaxed text-[var(--on-surface-variant)]">
								{record.message.snippet}
							</p>
						)}
					</div>
				</div>
			)}

			{record.evidenceText && (
				<div className="flex flex-col gap-1.5">
					<span className="font-body text-[11px] uppercase tracking-widest text-[var(--solenne-text-muted)]">
						Extracted from
					</span>
					<blockquote className="rounded-lg border-l-4 border-[var(--primary)] bg-[var(--surface-container-highest)]/40 p-4 text-sm italic leading-relaxed text-[var(--on-surface-variant)]">
						"{record.evidenceText}"
					</blockquote>
				</div>
			)}

			{actionError && (
				<p className="text-sm text-[var(--solenne-terracotta)]">
					{actionError}
				</p>
			)}
			{saveMessage && (
				<p className="text-sm text-[var(--solenne-green)]">{saveMessage}</p>
			)}
		</div>
	);
};
