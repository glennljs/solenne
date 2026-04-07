import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";

interface CandidateReviewActionsProps {
	candidateId: Id<"extractionCandidates">;
}

export function CandidateReviewActions({
	candidateId,
}: CandidateReviewActionsProps) {
	const approve = useMutation(api.ingestion.approveCandidate);
	const dismiss = useMutation(api.ingestion.dismissCandidate);
	const [inflight, setInflight] = useState<"approve" | "dismiss" | null>(null);
	const [error, setError] = useState<string | null>(null);

	const handleApprove = async () => {
		setInflight("approve");
		setError(null);
		try {
			await approve({ candidateId });
		} catch {
			setError("Failed to approve");
			setInflight(null);
		}
	};

	const handleDismiss = async () => {
		setInflight("dismiss");
		setError(null);
		try {
			await dismiss({ candidateId });
		} catch {
			setError("Failed to dismiss");
			setInflight(null);
		}
	};

	return (
		<div className="flex flex-col gap-1.5 pt-3">
			<div className="flex gap-2">
				<button
					type="button"
					disabled={inflight !== null}
					onClick={handleApprove}
					className="flex-1 text-xs font-body font-semibold px-3 py-2 rounded-lg bg-[var(--solenne-sage)] text-white hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
				>
					{inflight === "approve" ? "Approving…" : "Approve"}
				</button>
				<button
					type="button"
					disabled={inflight !== null}
					onClick={handleDismiss}
					className="flex-1 text-xs font-body font-medium px-3 py-2 rounded-lg text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container-high)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
				>
					{inflight === "dismiss" ? "Dismissing…" : "Dismiss"}
				</button>
			</div>
			{error && (
				<p className="text-[11px] text-[var(--solenne-terracotta)] text-center">
					{error}
				</p>
			)}
		</div>
	);
}
