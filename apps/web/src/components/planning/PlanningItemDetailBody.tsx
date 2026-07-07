import { Link } from "@tanstack/react-router";
import { ExternalLink, Mail, Quote } from "lucide-react";
import type { RefObject } from "react";
import { trackEvent } from "@/lib/analytics";
import type {
	HouseholdMemberOption,
	PlanningItemDetailMode,
} from "./PlanningItemDetailPanel.shared";
import { PlanningItemDetailTitleField } from "./PlanningItemDetailTitleField";
import { PlanningItemFormFields } from "./PlanningItemFormFields";
import {
	type DrawerRecord,
	FLAG_CATEGORIES,
	type PlanningFormState,
	type PlanningTimingMode,
	type PlanningValidationError,
} from "./planningItemDrawerShared";

const SECTION_LABEL_CLASS =
	"mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sage";

interface PlanningItemDetailBodyProps {
	content: {
		mode: PlanningItemDetailMode;
		record: DrawerRecord;
		form: PlanningFormState;
		members: HouseholdMemberOption[];
		confidencePercent: number | null;
		validationError: PlanningValidationError | null;
	};
	flagForm: {
		open: boolean;
		category: string | null;
		comment: string;
		inflightAction: string | null;
		ref: RefObject<HTMLDivElement | null>;
	};
	callbacks: {
		onFormChange: <K extends keyof PlanningFormState>(
			key: K,
			value: PlanningFormState[K],
		) => void;
		onAllDayChange: (checked: boolean) => void;
		onTimingModeChange: (timingMode: PlanningTimingMode) => void;
		onInteraction: () => void;
		onViewFullEmail?: () => void;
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
	const validationError = content.validationError;
	const titleError =
		validationError?.field === "title" ? validationError.message : null;
	const fieldErrors = {
		startAt:
			validationError?.field === "startAt" ? validationError.message : null,
		endAt: validationError?.field === "endAt" ? validationError.message : null,
		dueAt: validationError?.field === "dueAt" ? validationError.message : null,
		recurrenceInterval:
			validationError?.field === "recurrenceInterval"
				? validationError.message
				: null,
		recurrenceUntil:
			validationError?.field === "recurrenceUntil"
				? validationError.message
				: null,
		recurrenceCount:
			validationError?.field === "recurrenceCount"
				? validationError.message
				: null,
	};

	return (
		<div className="flex flex-col gap-6 px-5 pb-6 pt-5">
			<section className="space-y-3">
				<label htmlFor="planning-item-title" className="sr-only">
					Title
				</label>
				<PlanningItemDetailTitleField
					value={content.form.title}
					onChange={(value) => {
						callbacks.onFormChange("title", value);
						callbacks.onInteraction();
					}}
					error={titleError}
				/>
				{isCandidate && content.confidencePercent !== null
					? (() => {
							const isHigh = content.confidencePercent >= 65;
							const helper = isHigh
								? "The email was clear."
								: "The email was a bit ambiguous.";
							const color = isHigh
								? "var(--solenne-green)"
								: "var(--solenne-amber)";
							return (
								<div className="space-y-1">
									<div className="flex items-center gap-3">
										<span className="text-xs font-bold uppercase leading-none tracking-wide text-sage">
											Confidence
										</span>
										<div className="h-1 flex-1 overflow-hidden rounded-full bg-oat-light">
											<div
												className="h-full rounded-full transition-all duration-300"
												style={{
													width: `${content.confidencePercent}%`,
													background: color,
												}}
											/>
										</div>
										<span className="font-mono text-xs font-semibold tabular-nums text-espresso-75">
											{content.confidencePercent}%
										</span>
									</div>
									<p className="text-xs leading-none text-espresso-50">
										{helper}
									</p>
								</div>
							);
						})()
					: null}
			</section>

			<div className="h-px w-full bg-oat-light" />

			<PlanningItemFormFields
				form={content.form}
				showAssignee={content.mode === "item"}
				showRecurrence={content.mode === "item"}
				householdMembers={content.members}
				onFieldChange={callbacks.onFormChange}
				onAllDayChange={callbacks.onAllDayChange}
				onTimingModeChange={callbacks.onTimingModeChange}
				onInteraction={callbacks.onInteraction}
				fieldErrors={fieldErrors}
			/>

			{sourceLabel || content.record.evidenceText ? (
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

						{content.record.evidenceText ? (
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

						{content.record.message ? (
							<Link
								to="/emails/$messageId"
								params={{ messageId: content.record.message._id }}
								search={{
									highlight: content.record.evidenceText,
									from: "inbox",
								}}
								preload="intent"
								onClick={() => {
									trackEvent("candidate_view_full_email_clicked", {
										mode: content.mode,
									});
									callbacks.onViewFullEmail?.();
								}}
								className="inline-flex items-center gap-1.5 text-sm font-medium text-sage-dark no-underline transition-colors hover:text-sage"
							>
								View full email
								<ExternalLink className="h-3.5 w-3.5" />
							</Link>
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
		</div>
	);
};
