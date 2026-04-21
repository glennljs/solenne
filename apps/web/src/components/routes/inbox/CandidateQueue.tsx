import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { CandidateQueueHeader } from "./CandidateQueueHeader";
import { CandidateQueueList } from "./CandidateQueueList";

type CandidateQueueProps = {
	candidates: CandidateReviewItemData[];
	onOpenCandidate: (candidate: CandidateReviewItemData) => void;
	onCreateItem: () => void;
};

export const CandidateQueue = ({
	candidates,
	onOpenCandidate,
	onCreateItem,
}: CandidateQueueProps) => {
	const approve = useMutation(api.ingestion.approveCandidate);
	const dismiss = useMutation(api.ingestion.dismissCandidate);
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
		setInflight(candidateId);
		try {
			await approve({ candidateId });
		} finally {
			setInflight(null);
		}
	};

	const handleDismiss = async (candidateId: Id<"extractionCandidates">) => {
		setInflight(candidateId);
		try {
			await dismiss({ candidateId });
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
				onFilterChange={setFilter}
				onCreateItem={onCreateItem}
			/>
			<CandidateQueueList
				items={filteredItems}
				inflight={inflight}
				onOpenCandidate={onOpenCandidate}
				onApprove={(candidateId) => void handleApprove(candidateId)}
				onDismiss={(candidateId) => void handleDismiss(candidateId)}
			/>
		</div>
	);
};
