import { DatePicker } from "@solenne/ui";
import { Calendar, FileText, Mail, Quote, Tag, User } from "lucide-react";
import type { RefObject } from "react";
import { getItemTypeChoiceStyles } from "@/lib/itemTypeConfig";
import type {
	HouseholdMemberOption,
	PlanningItemDetailDraft,
	PlanningItemDetailMode,
} from "./PlanningItemDetailPanel.shared";
import { PlanningItemDetailTitleField } from "./PlanningItemDetailTitleField";
import {
	type DrawerRecord,
	FLAG_CATEGORIES,
	ITEM_TYPE_OPTIONS,
} from "./planningItemDrawerShared";

const SECTION_LABEL_CLASS =
	"mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sage";

interface PlanningItemDetailBodyProps {
	content: {
		mode: PlanningItemDetailMode;
		record: DrawerRecord;
		draft: PlanningItemDetailDraft;
		members: HouseholdMemberOption[];
		confidencePercent: number | null;
		actionError: string | null;
		saveMessage: string | null;
	};
	flagForm: {
		open: boolean;
		category: string | null;
		comment: string;
		inflightAction: string | null;
		ref: RefObject<HTMLDivElement | null>;
	};
	callbacks: {
		onDraftChange: <K extends keyof PlanningItemDetailDraft>(
			key: K,
			value: PlanningItemDetailDraft[K],
		) => void;
		onFlagCategoryChange: (value: string) => void;
		onFlagCommentChange: (value: string) => void;
		onShowFlagFormChange: (open: boolean) => void;
		onFlagSubmit: () => void;
	};
}

export const PlanningItemDetailBody = ({
	content,
	flagForm,
	callbacks,
}: PlanningItemDetailBodyProps) => {
	const isCandidate = content.mode === "candidate";
	const sourceLabel =
		content.record.message?.fromName ??
		content.record.message?.subject ??
		content.record.message?.fromAddress ??
		null;
	const sourceEmail = content.record.message?.fromAddress ?? null;

	return (
		<div className="flex flex-col gap-6 px-5 pb-6 pt-5">
			<section className="space-y-3">
				<label htmlFor="planning-item-title" className="sr-only">
					Title
				</label>
				<PlanningItemDetailTitleField
					value={content.draft.title}
					onChange={(value) => callbacks.onDraftChange("title", value)}
				/>
				{isCandidate && content.confidencePercent !== null ? (
					<div className="flex items-center gap-3">
						<span className={SECTION_LABEL_CLASS}>Confidence</span>
						<div className="h-1 flex-1 overflow-hidden rounded-full bg-oat-light">
							<div
								className="h-full rounded-full transition-all duration-300"
								style={{
									width: `${content.confidencePercent}%`,
									background:
										content.confidencePercent >= 65
											? "var(--solenne-green)"
											: "var(--solenne-amber)",
								}}
							/>
						</div>
						<span className="font-mono text-xs font-semibold tabular-nums text-espresso-75">
							{content.confidencePercent}%
						</span>
					</div>
				) : null}
			</section>

			<div className="h-px w-full bg-oat-light" />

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
							onClick={() => callbacks.onDraftChange("type", option.value)}
							className="cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
							style={getItemTypeChoiceStyles(
								content.draft.type === option.value,
								option.value,
							)}
						>
							{option.label}
						</button>
					))}
				</div>
			</section>

			<section>
				<label htmlFor="planning-item-when" className={SECTION_LABEL_CLASS}>
					<Calendar className="h-3 w-3" />
					When
				</label>
				<div className="flex flex-col gap-2">
					<DatePicker
						id="planning-item-when"
						mode={content.draft.allDay ? "date" : "datetime"}
						value={content.draft.primaryAt ?? undefined}
						onChange={(value) =>
							callbacks.onDraftChange(
								"primaryAt",
								value === undefined ? null : value,
							)
						}
						placeholder={
							content.draft.allDay ? "Pick a date" : "Pick a date and time"
						}
					/>
					<label className="flex cursor-pointer items-center gap-2 text-xs text-espresso-50">
						<input
							type="checkbox"
							checked={content.draft.allDay}
							onChange={(event) =>
								callbacks.onDraftChange("allDay", event.target.checked)
							}
							className="h-3.5 w-3.5 cursor-pointer accent-sage"
						/>
						All-day
					</label>
				</div>
			</section>

			{content.mode === "item" ? (
				<section>
					<span className={SECTION_LABEL_CLASS}>
						<User className="h-3 w-3" />
						Assignee
					</span>
					<div className="flex flex-wrap gap-1.5">
						<button
							type="button"
							onClick={() => callbacks.onDraftChange("ownerUserId", "")}
							className={`flex cursor-pointer items-center gap-1.5 rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
								!content.draft.ownerUserId
									? "bg-sage text-white"
									: "bg-oat-light text-espresso-50 hover:text-espresso"
							}`}
						>
							Unassigned
						</button>
						{content.members.map((member) => {
							const firstName = member.name.split(" ")[0] ?? member.name;
							return (
								<button
									key={member.userId}
									type="button"
									onClick={() =>
										callbacks.onDraftChange("ownerUserId", member.userId)
									}
									className={`flex cursor-pointer items-center gap-1.5 rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
										content.draft.ownerUserId === member.userId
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

			<section>
				<label htmlFor="planning-item-summary" className={SECTION_LABEL_CLASS}>
					<FileText className="h-3 w-3" />
					Notes
				</label>
				<textarea
					id="planning-item-summary"
					value={content.draft.summary}
					onChange={(event) =>
						callbacks.onDraftChange("summary", event.target.value)
					}
					placeholder="Add notes or details..."
					rows={3}
					className="w-full resize-none rounded-lg border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
				/>
			</section>

			{sourceLabel || (isCandidate && content.record.evidenceText) ? (
				<>
					<div className="h-px w-full bg-oat-light" />
					<section className="space-y-4">
						{sourceLabel ? (
							<div>
								<span className={SECTION_LABEL_CLASS}>
									<Mail className="h-3 w-3" />
									Extracted from
								</span>
								<p className="m-0 mt-2 text-sm font-medium text-espresso">
									{sourceLabel}
								</p>
								{sourceEmail ? (
									<p className="m-0 mt-1 font-mono text-xs text-espresso-50">
										{sourceEmail}
									</p>
								) : null}
							</div>
						) : null}

						{isCandidate && content.record.evidenceText ? (
							<div>
								<span className={SECTION_LABEL_CLASS}>
									<Quote className="h-3 w-3" />
									Extracted text
								</span>
								<blockquote className="m-0 mt-2 border-l-2 border-sage/40 pl-3 font-display text-sm italic leading-relaxed text-espresso-75">
									&ldquo;{content.record.evidenceText}&rdquo;
								</blockquote>
							</div>
						) : null}
					</section>
				</>
			) : null}

			{isCandidate && flagForm.open ? (
				<div
					ref={flagForm.ref}
					className="rounded-xl border border-oat bg-oat-light/40 px-4 py-4"
				>
					<p className="m-0 text-sm font-semibold text-espresso">
						Flag as incorrect
					</p>
					<p className="m-0 mt-1 text-xs text-espresso-50">
						Tell us what looks off - it helps improve future extractions.
					</p>
					<div className="mt-3 flex flex-wrap gap-1.5">
						{FLAG_CATEGORIES.map((category) => (
							<button
								key={category.value}
								type="button"
								onClick={() => callbacks.onFlagCategoryChange(category.value)}
								className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
									flagForm.category === category.value
										? "border-type-deadline bg-type-deadline/15 text-type-deadline"
										: "border-transparent bg-surface text-espresso-50 hover:text-espresso"
								}`}
							>
								{category.label}
							</button>
						))}
					</div>
					<textarea
						value={flagForm.comment}
						onChange={(event) =>
							callbacks.onFlagCommentChange(event.target.value)
						}
						rows={3}
						placeholder="Add context for the team"
						className="mt-3 w-full resize-none rounded-lg border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
					/>
					<div className="mt-3 flex gap-2">
						<button
							type="button"
							onClick={callbacks.onFlagSubmit}
							disabled={flagForm.inflightAction !== null}
							className="flex-1 rounded-lg border-none bg-type-deadline px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-type-deadline/90 disabled:cursor-not-allowed disabled:opacity-50"
						>
							{flagForm.inflightAction === "flag"
								? "Submitting..."
								: "Submit flag"}
						</button>
						<button
							type="button"
							onClick={() => callbacks.onShowFlagFormChange(false)}
							disabled={flagForm.inflightAction !== null}
							className="rounded-lg border-none bg-transparent px-4 py-2.5 text-sm font-medium text-espresso-50 transition-colors hover:text-espresso disabled:cursor-not-allowed disabled:opacity-50"
						>
							Cancel
						</button>
					</div>
				</div>
			) : null}

			{content.actionError ? (
				<p className="m-0 text-sm text-type-deadline">{content.actionError}</p>
			) : null}
			{content.saveMessage ? (
				<p className="m-0 text-sm text-sage">{content.saveMessage}</p>
			) : null}
		</div>
	);
};
