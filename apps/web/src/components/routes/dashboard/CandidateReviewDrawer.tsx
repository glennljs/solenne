import { api } from "@convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import {
	Sheet,
	SheetBody,
	SheetClose,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { CandidateReviewActions } from "./CandidateReviewActions";
import type { CandidateReviewItemData } from "./CandidateReviewCard";
import { CandidateReviewMeta } from "./CandidateReviewMeta";

const FLAG_CATEGORIES = [
	{ value: "wrong_date", label: "Wrong date/time" },
	{ value: "wrong_type", label: "Wrong type" },
	{ value: "doesnt_exist", label: "Doesn't exist" },
	{ value: "duplicate", label: "Duplicate" },
	{ value: "other", label: "Other" },
] as const;

interface CandidateReviewDrawerProps {
	candidate: CandidateReviewItemData | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function CandidateReviewDrawer({
	candidate,
	open,
	onOpenChange,
}: CandidateReviewDrawerProps) {
	const [showFlagForm, setShowFlagForm] = useState(false);
	const [flagCategory, setFlagCategory] = useState<string | null>(null);
	const [flagComment, setFlagComment] = useState("");
	const [flagInflight, setFlagInflight] = useState(false);
	const [flagError, setFlagError] = useState<string | null>(null);

	const flagCandidate = useMutation(api.ingestion.flagCandidate);

	const resetFlagForm = () => {
		setShowFlagForm(false);
		setFlagCategory(null);
		setFlagComment("");
		setFlagError(null);
		setFlagInflight(false);
	};

	const handleOpenChange = (next: boolean) => {
		if (!next) resetFlagForm();
		onOpenChange(next);
	};

	const handleSubmitFlag = async () => {
		if (!candidate) return;
		setFlagInflight(true);
		setFlagError(null);
		try {
			await flagCandidate({
				candidateId: candidate._id,
				category: flagCategory ?? undefined,
				comment: flagComment.trim() || undefined,
			});
			resetFlagForm();
			onOpenChange(false);
		} catch {
			setFlagError("Failed to submit flag");
			setFlagInflight(false);
		}
	};

	if (!candidate) return null;

	const confidencePercent =
		candidate.confidenceScore !== undefined
			? Math.round(candidate.confidenceScore * 100)
			: null;

	return (
		<Sheet open={open} onOpenChange={handleOpenChange}>
			<SheetContent>
				<SheetHeader>
					<div className="flex items-center justify-between">
						<div className="flex flex-col gap-2 pr-8">
							<SheetTitle className="font-display font-semibold text-[17px] tracking-[-0.01em] text-[var(--solenne-text-primary)] leading-[1.3]">
								{candidate.title}
							</SheetTitle>
							<div className="flex flex-wrap gap-1.5">
								{candidate.requiresReview && (
									<span className="font-display font-bold text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded-md whitespace-nowrap bg-[var(--solenne-amber-soft)] text-[var(--solenne-amber)]">
										REVIEW
									</span>
								)}
								{candidate.actionability === "fyi" && (
									<span className="font-display font-bold text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded-md whitespace-nowrap bg-[var(--solenne-blue-soft)] text-[var(--solenne-blue)]">
										FYI
									</span>
								)}
							</div>
						</div>
						<SheetClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="18"
								height="18"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
							>
								<title>Close</title>
								<path d="M18 6 6 18" />
								<path d="m6 6 12 12" />
							</svg>
							<span className="sr-only">Close</span>
						</SheetClose>
					</div>
				</SheetHeader>

				<SheetBody>
					<div className="flex flex-col gap-5">
						{/* Confidence score */}
						{confidencePercent !== null && (
							<div className="flex flex-col gap-1.5">
								<span className="font-display font-semibold text-[11px] uppercase tracking-[0.06em] text-[var(--solenne-text-muted)]">
									Confidence
								</span>
								<div className="flex items-center gap-2.5">
									<div className="flex-1 h-1.5 rounded-full bg-[var(--muted)] overflow-hidden">
										<div
											className="h-full rounded-full transition-all"
											style={{
												width: `${confidencePercent}%`,
												background:
													confidencePercent >= 65
														? "var(--solenne-green)"
														: "var(--solenne-amber)",
											}}
										/>
									</div>
									<span
										className="font-mono text-[12px] font-semibold"
										style={{
											color:
												confidencePercent >= 65
													? "var(--solenne-green)"
													: "var(--solenne-amber)",
										}}
									>
										{confidencePercent}%
									</span>
								</div>
							</div>
						)}

						{/* Summary */}
						{candidate.summary && (
							<div className="flex flex-col gap-1.5">
								<span className="font-display font-semibold text-[11px] uppercase tracking-[0.06em] text-[var(--solenne-text-muted)]">
									Summary
								</span>
								<p className="text-sm text-[var(--solenne-text-secondary)] leading-[1.5]">
									{candidate.summary}
								</p>
							</div>
						)}

						{/* Date / Location */}
						{(candidate.dueAt !== undefined ||
							candidate.startAt !== undefined ||
							candidate.location) && (
							<div className="flex flex-col gap-1.5">
								<span className="font-display font-semibold text-[11px] uppercase tracking-[0.06em] text-[var(--solenne-text-muted)]">
									Details
								</span>
								<CandidateReviewMeta
									actionability={candidate.actionability}
									dueAt={candidate.dueAt}
									startAt={candidate.startAt}
									endAt={candidate.endAt}
									allDay={candidate.allDay}
									location={candidate.location}
								/>
							</div>
						)}

						{/* Source message */}
						{candidate.message && (
							<div className="flex flex-col gap-1.5">
								<span className="font-display font-semibold text-[11px] uppercase tracking-[0.06em] text-[var(--solenne-text-muted)]">
									Source message
								</span>
								<div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] p-3 flex flex-col gap-2">
									{candidate.message.subject && (
										<p className="text-sm font-display font-semibold text-[var(--solenne-text-primary)] leading-[1.3]">
											{candidate.message.subject}
										</p>
									)}
									<div className="flex flex-col gap-0.5 text-[11px] font-mono text-[var(--solenne-text-muted)]">
										{candidate.message.fromName && (
											<span>
												From: {candidate.message.fromName}
												{candidate.message.fromAddress &&
													` <${candidate.message.fromAddress}>`}
											</span>
										)}
										<span>
											{new Date(candidate.message.receivedAt).toLocaleString(
												"en-US",
												{
													weekday: "short",
													month: "short",
													day: "numeric",
													hour: "numeric",
													minute: "2-digit",
												},
											)}
										</span>
									</div>
									{candidate.message.snippet && (
										<p className="text-xs text-[var(--solenne-text-secondary)] leading-[1.5] mt-1">
											{candidate.message.snippet}
										</p>
									)}
								</div>
							</div>
						)}

						{/* Evidence text */}
						{candidate.evidenceText && (
							<div className="flex flex-col gap-1.5">
								<span className="font-display font-semibold text-[11px] uppercase tracking-[0.06em] text-[var(--solenne-text-muted)]">
									Extracted from
								</span>
								<blockquote className="text-sm italic text-[var(--solenne-text-secondary)] leading-[1.5] border-l-2 border-[var(--border)] pl-3">
									"{candidate.evidenceText}"
								</blockquote>
							</div>
						)}
					</div>
				</SheetBody>

				<SheetFooter>
					<div className="w-full flex flex-col gap-3">
						{!showFlagForm && (
							<>
								<CandidateReviewActions candidateId={candidate._id} />
								<button
									type="button"
									onClick={() => setShowFlagForm(true)}
									className="text-xs font-display text-[var(--solenne-text-muted)] hover:text-[var(--solenne-accent)] transition-colors self-center"
								>
									Flag as incorrect
								</button>
							</>
						)}

						{showFlagForm && (
							<div className="flex flex-col gap-3 border-t border-[var(--border)] pt-3">
								<span className="font-display font-semibold text-[13px] text-[var(--solenne-text-primary)]">
									What's wrong with this item?
								</span>

								{/* Category chips */}
								<div className="flex flex-wrap gap-1.5">
									{FLAG_CATEGORIES.map((cat) => (
										<button
											key={cat.value}
											type="button"
											onClick={() =>
												setFlagCategory(
													flagCategory === cat.value ? null : cat.value,
												)
											}
											className={`text-[11px] font-display font-semibold px-2.5 py-1 rounded-md border transition-colors ${
												flagCategory === cat.value
													? "bg-[var(--solenne-accent-soft)] text-[var(--solenne-accent)] border-[var(--solenne-accent)]/20"
													: "bg-[var(--muted)] text-[var(--solenne-text-muted)] border-[var(--border)] hover:border-[var(--solenne-text-faint)]"
											}`}
										>
											{cat.label}
										</button>
									))}
								</div>

								{/* Free-text comment */}
								<textarea
									value={flagComment}
									onChange={(e) => setFlagComment(e.target.value)}
									placeholder="What's wrong? (optional)"
									rows={2}
									className="w-full text-sm rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-[var(--solenne-text-primary)] placeholder:text-[var(--solenne-text-muted)] focus:outline-none focus:ring-2 focus:ring-ring resize-none"
								/>

								{/* Privacy notice */}
								<p className="text-[10px] text-[var(--solenne-text-muted)] leading-[1.4]">
									This feedback is reviewed by our team to improve extraction
									quality. It is never used as model training data.
								</p>

								{flagError && (
									<p className="text-[11px] text-[var(--solenne-accent)] text-center">
										{flagError}
									</p>
								)}

								{/* Actions */}
								<div className="flex gap-2">
									<button
										type="button"
										disabled={flagInflight}
										onClick={handleSubmitFlag}
										className="flex-1 text-xs font-display font-semibold tracking-wide px-3 py-1.5 rounded-md bg-[var(--solenne-accent-soft)] text-[var(--solenne-accent)] border border-[var(--solenne-accent)]/20 hover:bg-[var(--solenne-accent)]/15 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
									>
										{flagInflight ? "Submitting..." : "Submit Flag"}
									</button>
									<button
										type="button"
										disabled={flagInflight}
										onClick={resetFlagForm}
										className="text-xs font-display text-[var(--solenne-text-muted)] hover:text-[var(--solenne-text-primary)] transition-colors px-3 py-1.5"
									>
										Cancel
									</button>
								</div>
							</div>
						)}
					</div>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
}
