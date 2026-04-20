import type { Id } from "@convex/_generated/dataModel";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { CandidateQueueEmptyState } from "./CandidateQueueEmptyState";
import { CandidateQueueRow } from "./CandidateQueueRow";

type CandidateQueueListProps = {
	items: CandidateReviewItemData[];
	inflight: Id<"extractionCandidates"> | null;
	onOpenCandidate: (candidate: CandidateReviewItemData) => void;
	onApprove: (candidateId: Id<"extractionCandidates">) => void;
	onDismiss: (candidateId: Id<"extractionCandidates">) => void;
};

export const CandidateQueueList = ({
	items,
	inflight,
	onOpenCandidate,
	onApprove,
	onDismiss,
}: CandidateQueueListProps) => (
	<div className="divide-y divide-oat">
		{items.length === 0 ? (
			<CandidateQueueEmptyState />
		) : (
			items.map((item) => (
				<CandidateQueueRow
					key={item._id}
					item={item}
					isBusy={inflight === item._id}
					onOpenCandidate={onOpenCandidate}
					onApprove={onApprove}
					onDismiss={onDismiss}
				/>
			))
		)}
	</div>
);
