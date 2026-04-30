import type { Id } from "@convex/_generated/dataModel";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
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
}: CandidateQueueListProps) => {
	if (items.length === 0) return null;
	return (
		<div className="divide-y divide-oat">
			{items.map((item) => (
				<CandidateQueueRow
					key={item._id}
					item={item}
					isBusy={inflight === item._id}
					onOpenCandidate={onOpenCandidate}
					onApprove={onApprove}
					onDismiss={onDismiss}
				/>
			))}
		</div>
	);
};
