import type { Id } from "@convex/_generated/dataModel";
import { CandidateReviewActions } from "./CandidateReviewActions";
import { CandidateReviewMeta } from "./CandidateReviewMeta";

const TYPE_CONFIG: Record<
	string,
	{ label: string; color: string; softColor: string; icon: string }
> = {
	task: {
		label: "Task",
		color: "var(--solenne-text-muted)",
		softColor: "var(--surface-container)",
		icon: "task_alt",
	},
	event: {
		label: "Event",
		color: "var(--solenne-blue)",
		softColor: "var(--solenne-blue-soft)",
		icon: "event",
	},
	deadline: {
		label: "Deadline",
		color: "var(--solenne-amber)",
		softColor: "var(--solenne-amber-soft)",
		icon: "schedule",
	},
	payment: {
		label: "Payment",
		color: "var(--solenne-sage)",
		softColor: "var(--solenne-sage-soft)",
		icon: "payments",
	},
	form: {
		label: "Form",
		color: "var(--solenne-violet)",
		softColor: "var(--solenne-violet-soft)",
		icon: "description",
	},
	pickup: {
		label: "Pickup",
		color: "var(--solenne-sage)",
		softColor: "var(--solenne-sage-soft)",
		icon: "directions_car",
	},
	bring: {
		label: "Bring",
		color: "var(--solenne-sage)",
		softColor: "var(--solenne-sage-soft)",
		icon: "shopping_bag",
	},
	other: {
		label: "Other",
		color: "var(--solenne-text-muted)",
		softColor: "var(--surface-container)",
		icon: "inbox",
	},
};

export interface CandidateReviewItemData {
	_id: Id<"extractionCandidates">;
	updatedAt: number;
	actionability: "action" | "fyi";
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
	onClick?: () => void;
}

export function CandidateReviewCard({
	candidate,
	onClick,
}: CandidateReviewCardProps) {
	const config = TYPE_CONFIG[candidate.itemType] ?? TYPE_CONFIG.other;
	const isFyi = candidate.actionability === "fyi";

	return (
		<article
			className="group bg-[var(--surface-container-lowest)] rounded-lg p-5 flex flex-col gap-3 transition-all duration-200 hover:shadow-[var(--solenne-card-shadow-hover)] border border-[var(--outline-variant)]/10 cursor-pointer"
			style={{
				background: isFyi
					? "var(--surface-container-low)"
					: "var(--surface-container-lowest)",
			}}
		>
			<button
				type="button"
				onClick={onClick}
				className="w-full text-left"
				aria-label={`Open details for ${candidate.title}`}
			>
				<div className="flex gap-4 items-start">
					<div
						className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 relative"
						style={{
							background: config.softColor,
							color: config.color,
						}}
					>
						<span
							className="material-symbols-outlined"
							style={{ fontSize: "18px" }}
						>
							{config.icon}
						</span>
						{candidate.requiresReview && (
							<div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-[var(--solenne-terracotta)] rounded-full border-2 border-[var(--background)]" />
						)}
					</div>
					<div className="flex-1 min-w-0">
						<div className="flex items-center gap-2 mb-1 flex-wrap">
							<span
								className="text-[10px] font-body font-medium uppercase tracking-widest"
								style={{ color: config.color }}
							>
								{config.label}
							</span>
							{candidate.requiresReview && (
								<span className="text-[10px] font-body font-medium uppercase tracking-widest text-[var(--solenne-terracotta)]">
									· Review
								</span>
							)}
							{isFyi && (
								<span className="text-[10px] font-body font-medium uppercase tracking-widest text-[var(--solenne-blue)]">
									· FYI
								</span>
							)}
						</div>
						<h3 className="font-body font-medium text-[var(--on-surface)] text-base leading-snug">
							{candidate.title}
						</h3>

						{candidate.confidenceScore !== undefined &&
							candidate.confidenceScore < 0.65 && (
								<p className="text-xs text-[var(--solenne-amber)] mt-0.5">
									Low confidence
								</p>
							)}
					</div>
				</div>

				{candidate.summary && (
					<p className="text-sm text-[var(--on-surface-variant)] leading-relaxed px-1 pt-1">
						{candidate.summary}
					</p>
				)}

				<CandidateReviewMeta
					actionability={candidate.actionability}
					dueAt={candidate.dueAt}
					startAt={candidate.startAt}
					endAt={candidate.endAt}
					allDay={candidate.allDay}
					location={candidate.location}
					evidenceText={candidate.evidenceText}
				/>
			</button>

			<CandidateReviewActions candidateId={candidate._id} />
		</article>
	);
}
