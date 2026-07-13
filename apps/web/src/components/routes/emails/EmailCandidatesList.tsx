import type { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { WITHHELD_RETENTION_DAYS } from "@solenne/constants";
import { IconButton, TypeBadge } from "@solenne/ui";
import { Link } from "@tanstack/react-router";
import type { FunctionReturnType } from "convex/server";
import { Check, Loader2, Lock, Paperclip, Sparkles, X } from "lucide-react";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { getItemType } from "@/lib/itemTypeConfig";
import {
	EmailReprocessBanner,
	EmailReprocessButton,
	EmailReprocessProgress,
} from "./EmailReprocessControls";
import type { EmailReprocessControlsState } from "./emailReprocess";

type MessageForReview = FunctionReturnType<
	typeof api.ingestion.getMessageForReview
>;
type CandidateSummary = NonNullable<MessageForReview>["candidates"][number];
type ExtractionRunSummary = NonNullable<
	NonNullable<MessageForReview>["extractionRun"]
>;

type EmailCandidatesListProps = {
	candidates: CandidateSummary[];
	extractionRun: ExtractionRunSummary | null;
	isExtractionProcessing: boolean;
	isWithheld: boolean;
	reprocess: EmailReprocessControlsState;
	inflightCandidateId: Id<"extractionCandidates"> | null;
	onReviewCandidate: (candidate: CandidateReviewItemData) => void;
	onOpenPromotedItem: (itemId: Id<"items">) => void;
	onApproveCandidate: (candidateId: Id<"extractionCandidates">) => void;
	onDismissCandidate: (candidateId: Id<"extractionCandidates">) => void;
};

const NO_EXTRACTION_REASON_LABELS = {
	no_relevance_found: "Email did not look relevant to household planning.",
	no_actionable_items_found: "No actionable household items found.",
	insufficient_content: "Not enough email content to extract items.",
	unclear_or_ambiguous: "No clear household items found.",
	no_candidates_found: "No extractable items found.",
	other: "No extractable items found.",
} as const;

export const getNoExtractionReasonLabel = (
	reason: ExtractionRunSummary["noExtractionReason"] | undefined,
) => {
	if (!reason) return "No extractable items found.";
	return NO_EXTRACTION_REASON_LABELS[reason] ?? "No extractable items found.";
};

const STATUS_META: Record<
	Exclude<CandidateSummary["status"], "pendingReview">,
	{ label: string; className: string }
> = {
	promoted: {
		label: "Added",
		className: "bg-sage-light text-sage-dark",
	},
	dismissed: {
		label: "Dismissed",
		className: "bg-oat-light text-espresso-50",
	},
};

const getConfidenceDotClass = (score: number) => {
	if (score >= 0.9) return "bg-sage";
	if (score >= 0.7) return "bg-solenne-amber";
	return "bg-stone";
};

const toReviewItem = (
	candidate: CandidateSummary,
): CandidateReviewItemData => ({
	_id: candidate._id,
	updatedAt: candidate.updatedAt,
	actionability: candidate.actionability,
	itemType: candidate.itemType,
	title: candidate.title,
	summary: candidate.summary,
	evidenceText: candidate.evidenceText,
	evidenceSource: candidate.evidenceSource,
	attachmentFilename: candidate.attachmentFilename,
	confidenceScore: candidate.confidenceScore,
	requiresReview: candidate.requiresReview,
	dueAt: candidate.dueAt,
	startAt: candidate.startAt,
	endAt: candidate.endAt,
	allDay: candidate.allDay,
	message: candidate.message,
});

export const EmailCandidatesList = ({
	candidates,
	extractionRun,
	isExtractionProcessing,
	isWithheld,
	reprocess,
	inflightCandidateId,
	onReviewCandidate,
	onOpenPromotedItem,
	onApproveCandidate,
	onDismissCandidate,
}: EmailCandidatesListProps) => {
	if (candidates.length === 0) {
		// A withheld email was stored but never processed (read-only mode), so it
		// has no extraction run — show why instead of "no items found".
		if (isWithheld) {
			return (
				<div className="rounded-xl border border-oat bg-oat-light px-5 py-6">
					<div className="flex items-center gap-2">
						<Lock className="h-4 w-4 shrink-0 text-espresso-50" aria-hidden />
						<p className="m-0 text-sm font-medium text-espresso">
							Held — not processed yet
						</p>
					</div>
					<p className="m-0 mt-1 text-xs leading-relaxed text-espresso-75">
						This email is saved but won't be turned into reminders, events, and
						tasks until you subscribe.{" "}
						<Link
							to="/settings"
							search={{ tab: "billing" }}
							className="font-medium text-sage-dark underline"
						>
							Subscribe to process it
						</Link>
						.
					</p>
					<p className="m-0 mt-2 text-xs text-espresso-50">
						Held emails are kept for {WITHHELD_RETENTION_DAYS} days.
					</p>
				</div>
			);
		}
		if (isExtractionProcessing || reprocess.isReprocessing) {
			return (
				<div className="rounded-xl border border-dashed border-stone/60 px-5 py-6">
					<div className="flex items-center gap-2">
						<Loader2
							className="h-4 w-4 animate-spin text-solenne-amber"
							aria-hidden
						/>
						<p className="m-0 text-sm font-medium text-espresso-75">
							Processing email...
						</p>
					</div>
					<p className="m-0 mt-1 text-xs text-espresso-50">
						Solenne is checking this email for household items.
					</p>
				</div>
			);
		}
		return (
			<div className="rounded-xl border border-dashed border-stone/60 px-5 py-6">
				<p className="m-0 text-sm text-espresso-50">
					{getNoExtractionReasonLabel(extractionRun?.noExtractionReason)}
				</p>
				{reprocess.banner ? (
					<div className="mt-3">
						<EmailReprocessBanner banner={reprocess.banner} />
					</div>
				) : null}
				<EmailReprocessButton reprocess={reprocess} className="mt-3" />
			</div>
		);
	}

	return (
		<section className="space-y-3">
			<div className="flex items-center gap-2">
				<Sparkles className="h-3.5 w-3.5 text-sage" />
				<h2 className="m-0 font-display text-[13px] font-medium uppercase tracking-[0.08em] text-espresso-75">
					Extracted items
				</h2>
				<span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-oat-light px-1.5 text-[11px] font-medium text-espresso-75">
					{candidates.length}
				</span>
				<EmailReprocessButton reprocess={reprocess} className="ml-auto" />
			</div>
			{reprocess.isReprocessing ? <EmailReprocessProgress /> : null}
			<EmailReprocessBanner banner={reprocess.banner} />
			<div className="divide-y divide-oat overflow-hidden rounded-2xl border border-oat bg-surface shadow-sm">
				{candidates.map((candidate) => {
					const isReviewable = candidate.status === "pendingReview";
					const statusMeta =
						candidate.status === "pendingReview"
							? null
							: STATUS_META[candidate.status];
					const itemType = getItemType(candidate.itemType);
					const confidencePct =
						typeof candidate.confidenceScore === "number"
							? Math.round(candidate.confidenceScore * 100)
							: null;
					const isBusy = inflightCandidateId === candidate._id;
					const promotedItemId =
						candidate.status === "promoted" ? candidate.promotedItemId : null;
					const fromAttachment = candidate.evidenceSource === "attachment";
					const isNew = reprocess.newCandidateIds.has(candidate._id);
					const candidateContent = (
						<>
							<div className="flex flex-wrap items-center gap-2">
								<TypeBadge className="shrink-0" itemType={itemType} />
								{isNew ? (
									<span className="inline-flex shrink-0 items-center rounded-full bg-sage px-2 py-0.5 text-[11px] font-medium text-white">
										New
									</span>
								) : null}
								{confidencePct !== null ? (
									<span className="inline-flex items-center gap-1 text-[11px] text-espresso-50">
										<span
											className={`h-1.5 w-1.5 rounded-full ${getConfidenceDotClass(
												candidate.confidenceScore ?? 0,
											)}`}
											aria-hidden
										/>
										{confidencePct}%
									</span>
								) : null}
								{fromAttachment ? (
									<span
										className="inline-flex max-w-[220px] items-center gap-1 rounded-full bg-oat-light px-2 py-0.5 text-[11px] text-espresso-75"
										title={
											candidate.attachmentFilename
												? `From attachment: ${candidate.attachmentFilename}`
												: "From attachment"
										}
									>
										<Paperclip className="h-3 w-3 shrink-0" aria-hidden />
										<span className="truncate">
											{candidate.attachmentFilename ?? "From attachment"}
										</span>
									</span>
								) : null}
							</div>
							<p className="m-0 mt-2 font-display text-[15px] font-medium leading-snug text-espresso">
								{candidate.title}
							</p>
							{candidate.summary ? (
								<p className="m-0 mt-1 text-sm leading-relaxed text-espresso-75">
									{candidate.summary}
								</p>
							) : null}
						</>
					);

					if (promotedItemId) {
						return (
							<div
								key={candidate._id}
								className="group flex items-center gap-3 px-5 py-4"
							>
								<button
									type="button"
									onClick={() => onOpenPromotedItem(promotedItemId)}
									className="min-w-0 flex-1 cursor-pointer border-none bg-transparent p-0 text-left"
								>
									{candidateContent}
								</button>
								{statusMeta ? (
									<span
										className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
									>
										{statusMeta.label}
									</span>
								) : null}
							</div>
						);
					}

					return (
						<div
							key={candidate._id}
							className="group flex items-center gap-3 px-5 py-4"
						>
							{isReviewable ? (
								<button
									type="button"
									onClick={() => onReviewCandidate(toReviewItem(candidate))}
									className="min-w-0 flex-1 cursor-pointer border-none bg-transparent p-0 text-left"
								>
									{candidateContent}
								</button>
							) : (
								<div className="min-w-0 flex-1">{candidateContent}</div>
							)}

							<div className="flex shrink-0 items-center self-center">
								{isReviewable ? (
									<div className="flex items-center gap-1.5 opacity-60 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
										<IconButton
											disabled={isBusy}
											onClick={() => onApproveCandidate(candidate._id)}
											title="Add to calendar"
											className="h-8 w-8"
											size="sm"
											variant="secondary"
										>
											<Check className="h-4 w-4" />
										</IconButton>
										<IconButton
											disabled={isBusy}
											onClick={() => onDismissCandidate(candidate._id)}
											title="Dismiss"
											className="h-8 w-8 bg-oat-light text-espresso-50 hover:bg-type-deadline/15 hover:text-type-deadline"
											size="sm"
											variant="ghost"
										>
											<X className="h-4 w-4" />
										</IconButton>
									</div>
								) : statusMeta ? (
									<span
										className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
									>
										{statusMeta.label}
									</span>
								) : null}
							</div>
						</div>
					);
				})}
			</div>
		</section>
	);
};
