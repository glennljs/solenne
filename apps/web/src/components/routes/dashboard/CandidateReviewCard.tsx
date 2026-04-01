import type { Id } from "@convex/_generated/dataModel";
import { CandidateReviewActions } from "./CandidateReviewActions";
import { CandidateReviewMeta } from "./CandidateReviewMeta";

const TYPE_CONFIG: Record<
	string,
	{ label: string; color: string; softColor: string; borderColor: string }
> = {
	task: {
		label: "TASK",
		color: "var(--solenne-text-muted)",
		softColor: "rgba(138,138,138,0.08)",
		borderColor: "var(--solenne-text-muted)",
	},
	event: {
		label: "EVENT",
		color: "var(--solenne-blue)",
		softColor: "var(--solenne-blue-soft)",
		borderColor: "var(--solenne-blue)",
	},
	deadline: {
		label: "DEADLINE",
		color: "var(--solenne-amber)",
		softColor: "var(--solenne-amber-soft)",
		borderColor: "var(--solenne-amber)",
	},
	payment: {
		label: "PAYMENT",
		color: "var(--solenne-accent)",
		softColor: "var(--solenne-accent-soft)",
		borderColor: "var(--solenne-accent)",
	},
	form: {
		label: "FORM",
		color: "var(--solenne-violet)",
		softColor: "var(--solenne-violet-soft)",
		borderColor: "var(--solenne-violet)",
	},
	pickup: {
		label: "PICKUP",
		color: "var(--solenne-green)",
		softColor: "var(--solenne-green-soft)",
		borderColor: "var(--solenne-green)",
	},
	bring: {
		label: "BRING",
		color: "var(--solenne-green)",
		softColor: "var(--solenne-green-soft)",
		borderColor: "var(--solenne-green)",
	},
	other: {
		label: "OTHER",
		color: "var(--solenne-text-muted)",
		softColor: "rgba(138,138,138,0.08)",
		borderColor: "var(--solenne-text-muted)",
	},
};

export interface CandidateReviewItemData {
	_id: Id<"extractionCandidates">;
	itemType: string;
	title: string;
	summary?: string;
	location?: string;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	confidenceScore?: number;
	requiresReview: boolean;
	evidenceText?: string;
	message: {
		subject?: string;
		fromName?: string;
		fromAddress?: string;
		receivedAt: number;
		snippet?: string;
	} | null;
}

interface CandidateReviewCardProps {
	candidate: CandidateReviewItemData;
}

export function CandidateReviewCard({ candidate }: CandidateReviewCardProps) {
	const config = TYPE_CONFIG[candidate.itemType] ?? TYPE_CONFIG.other;

	return (
		<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] p-4 md:px-[18px] shadow-[var(--solenne-card-shadow)] relative overflow-hidden">
			{/* Left color bar */}
			<div
				className="absolute left-0 top-0 bottom-0 w-[3.5px] rounded-l-[var(--radius)]"
				style={{ background: config.borderColor }}
			/>

			{/* Card top: title + badges */}
			<div className="flex justify-between gap-2 mb-1">
				<span className="font-display font-semibold text-[15px] tracking-[-0.01em] text-[var(--solenne-text-primary)] leading-[1.3] flex-1">
					{candidate.title}
				</span>
				<div className="flex gap-1.5 flex-shrink-0 self-start">
					{candidate.requiresReview && (
						<span className="font-display font-bold text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded-md whitespace-nowrap bg-[var(--solenne-amber-soft)] text-[var(--solenne-amber)]">
							REVIEW
						</span>
					)}
					<span
						className="font-display font-bold text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded-md whitespace-nowrap"
						style={{
							background: config.softColor,
							color: config.color,
						}}
					>
						{config.label}
					</span>
				</div>
			</div>

			{/* Low confidence cue */}
			{candidate.confidenceScore !== undefined &&
				candidate.confidenceScore < 0.65 && (
					<div className="text-[11px] text-[var(--solenne-amber)] font-mono mb-1">
						Low confidence
					</div>
				)}

			{/* Summary */}
			{candidate.summary && (
				<div className="text-xs text-[var(--solenne-text-secondary)] py-1.5 px-2.5 bg-[var(--background)] rounded-[var(--radius-sm)] leading-[1.4]">
					{candidate.summary}
				</div>
			)}

			<CandidateReviewMeta
				dueAt={candidate.dueAt}
				startAt={candidate.startAt}
				endAt={candidate.endAt}
				allDay={candidate.allDay}
				location={candidate.location}
				evidenceText={candidate.evidenceText}
			/>

			<CandidateReviewActions candidateId={candidate._id} />
		</div>
	);
}
