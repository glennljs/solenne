import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import type {
	DrawerMode,
	DrawerRecord,
	ItemDrawerData,
	ItemTypeValue,
	PlanningFormState,
} from "./planningItemDrawerShared";
import {
	ACTIONABILITY_OPTIONS,
	FLAG_CATEGORIES,
	ITEM_TYPE_OPTIONS,
} from "./planningItemDrawerShared";

interface PlanningItemDrawerBodyProps {
	mode: DrawerMode;
	item: ItemDrawerData | null | undefined;
	record: DrawerRecord | null;
	form: PlanningFormState;
	confidencePercent: number | null;
	actionError: string | null;
	saveMessage: string | null;
	showFlagForm: boolean;
	flagCategory: string | null;
	flagComment: string;
	inflightAction: string | null;
	onFieldChange: <K extends keyof PlanningFormState>(
		key: K,
		value: PlanningFormState[K],
	) => void;
	onAllDayChange: (checked: boolean) => void;
	onFlagCategoryChange: (value: string) => void;
	onFlagCommentChange: (value: string) => void;
	onShowFlagFormChange: (open: boolean) => void;
	onFlagSubmit: () => void;
}

export const PlanningItemDrawerBody = ({
	mode,
	item,
	record,
	form,
	confidencePercent,
	actionError,
	saveMessage,
	showFlagForm,
	flagCategory,
	flagComment,
	inflightAction,
	onFieldChange,
	onAllDayChange,
	onFlagCategoryChange,
	onFlagCommentChange,
	onShowFlagFormChange,
	onFlagSubmit,
}: PlanningItemDrawerBodyProps) => {
	if (mode === "item" && item === undefined) {
		return (
			<div className="py-12 text-sm text-[var(--solenne-text-muted)]">
				Loading item details...
			</div>
		);
	}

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
					<label
						htmlFor="planning-item-title"
						className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
					>
						Title
					</label>
					<Input
						id="planning-item-title"
						value={form.title}
						onChange={(event) => onFieldChange("title", event.target.value)}
					/>
				</div>

				<div className="grid gap-1.5">
					<label
						htmlFor="planning-item-summary"
						className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
					>
						Description
					</label>
					<textarea
						id="planning-item-summary"
						value={form.summary}
						onChange={(event) => onFieldChange("summary", event.target.value)}
						rows={4}
						className="min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
					/>
				</div>

				<div className="grid gap-4 sm:grid-cols-2">
					<div className="grid gap-1.5">
						<label
							htmlFor="planning-item-type"
							className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
						>
							Type
						</label>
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
						<label
							htmlFor="planning-item-actionability"
							className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
						>
							Category
						</label>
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
					<label
						htmlFor="planning-item-location"
						className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
					>
						Location
					</label>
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
						<label
							htmlFor="planning-item-start"
							className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
						>
							Start
						</label>
						<Input
							id="planning-item-start"
							type={form.allDay ? "date" : "datetime-local"}
							value={form.startAt}
							onChange={(event) => onFieldChange("startAt", event.target.value)}
						/>
					</div>

					<div className="grid gap-1.5">
						<label
							htmlFor="planning-item-end"
							className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
						>
							End
						</label>
						<Input
							id="planning-item-end"
							type={form.allDay ? "date" : "datetime-local"}
							value={form.endAt}
							onChange={(event) => onFieldChange("endAt", event.target.value)}
						/>
					</div>
				</div>

				<div className="grid gap-1.5">
					<label
						htmlFor="planning-item-due"
						className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
					>
						Due
					</label>
					<Input
						id="planning-item-due"
						type={form.allDay ? "date" : "datetime-local"}
						value={form.dueAt}
						onChange={(event) => onFieldChange("dueAt", event.target.value)}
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

			{mode === "candidate" && showFlagForm && (
				<div className="rounded-xl border border-[var(--outline-variant)]/30 bg-[var(--surface-container-low)] p-4">
					<p className="text-sm font-medium text-[var(--on-surface)]">
						Flag as incorrect
					</p>
					<div className="mt-3 flex flex-wrap gap-2">
						{FLAG_CATEGORIES.map((category) => (
							<button
								key={category.value}
								type="button"
								onClick={() => onFlagCategoryChange(category.value)}
								className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
									flagCategory === category.value
										? "bg-[var(--solenne-terracotta)] text-white"
										: "bg-[var(--background)] text-[var(--on-surface-variant)]"
								}`}
							>
								{category.label}
							</button>
						))}
					</div>
					<textarea
						value={flagComment}
						onChange={(event) => onFlagCommentChange(event.target.value)}
						rows={3}
						placeholder="Add context for the team"
						className="mt-3 min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
					/>
					<div className="mt-3 flex gap-2">
						<button
							type="button"
							disabled={inflightAction !== null}
							onClick={onFlagSubmit}
							className="flex-1 rounded-lg bg-[var(--solenne-terracotta)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
						>
							{inflightAction === "flag" ? "Submitting..." : "Submit Flag"}
						</button>
						<button
							type="button"
							disabled={inflightAction !== null}
							onClick={() => onShowFlagFormChange(false)}
							className="rounded-lg px-3 py-2 text-sm text-[var(--on-surface-variant)]"
						>
							Cancel
						</button>
					</div>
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
