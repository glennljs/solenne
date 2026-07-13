import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { trackEvent } from "@/lib/analytics";
import { log } from "@/lib/logger";
import { showUndoToast } from "@/lib/undoToast";
import { CandidateQueueHeader } from "./CandidateQueueHeader";
import { CandidateQueueList } from "./CandidateQueueList";

type CandidateQueueProps = {
	candidates: CandidateReviewItemData[];
	onOpenCandidate: (candidate: CandidateReviewItemData) => void;
	ensureCanWrite: (action: string) => boolean;
	handleWriteError: (error: unknown, action: string) => boolean;
};

export const CandidateQueue = ({
	candidates,
	onOpenCandidate,
	ensureCanWrite,
	handleWriteError,
}: CandidateQueueProps) => {
	const approve = useMutation(api.ingestion.approveCandidate);
	const dismiss = useMutation(api.ingestion.dismissCandidate);
	const restore = useMutation(api.ingestion.restoreCandidate);
	const [filter, setFilter] = useState("all");
	const [inflight, setInflight] = useState<Id<"extractionCandidates"> | null>(
		null,
	);
	const types = [
		"all",
		...new Set(candidates.map((candidate) => candidate.itemType)),
	];
	const filteredItems =
		filter === "all"
			? candidates
			: candidates.filter((candidate) => candidate.itemType === filter);

	const handleApprove = async (candidateId: Id<"extractionCandidates">) => {
		if (!ensureCanWrite("approve_candidate")) return;
		setInflight(candidateId);
		try {
			await approve({ candidateId });
			const candidate = candidates.find((item) => item._id === candidateId);
			if (candidate) {
				trackEvent("inbox_candidate_approved", {
					itemType: candidate.itemType,
				});
			}
		} catch (error) {
			handleWriteError(error, "approve_candidate");
			log.error("Approve candidate failed", {
				candidateId,
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setInflight(null);
		}
	};

	const handleDismiss = async (candidateId: Id<"extractionCandidates">) => {
		if (!ensureCanWrite("dismiss_candidate")) return;
		setInflight(candidateId);
		try {
			await dismiss({ candidateId });
			const candidate = candidates.find((item) => item._id === candidateId);
			if (candidate) {
				trackEvent("inbox_candidate_dismissed", {
					itemType: candidate.itemType,
				});
			}
			showUndoToast({
				message: "Candidate dismissed",
				onUndo: async () => {
					await restore({ candidateId });
				},
			});
		} catch (error) {
			handleWriteError(error, "dismiss_candidate");
			log.error("Dismiss candidate failed", {
				candidateId,
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setInflight(null);
		}
	};

	return (
		<div className="overflow-hidden rounded-xl border border-oat bg-surface">
			<CandidateQueueHeader
				candidateCount={candidates.length}
				filter={filter}
				types={types}
				onFilterChange={(nextFilter) => {
					setFilter(nextFilter);
					trackEvent("inbox_candidate_filter_changed", {
						filter: nextFilter,
					});
				}}
			/>
			<CandidateQueueList
				items={filteredItems}
				inflight={inflight}
				onOpenCandidate={(candidate) => {
					trackEvent("inbox_candidate_opened", {
						itemType: candidate.itemType,
					});
					onOpenCandidate(candidate);
				}}
				onApprove={(candidateId) => void handleApprove(candidateId)}
				onDismiss={(candidateId) => void handleDismiss(candidateId)}
			/>
		</div>
	);
};
