import { Fragment } from "react";
import { View } from "react-native";
import type { Id } from "@convex/_generated/dataModel";

import { Card } from "@/design/primitives";

import { CandidateRow, type InboxCandidate } from "./CandidateRow";
import { SectionEyebrow } from "./SectionEyebrow";
import { SectionRowDivider } from "./SectionRowDivider";

type CandidateSectionProps = {
	candidates: InboxCandidate[];
	onApprove: (candidateId: Id<"extractionCandidates">) => void;
	onDismiss: (candidateId: Id<"extractionCandidates">) => void;
	busyCandidateId?: Id<"extractionCandidates"> | null;
};

export const CandidateSection = ({
	candidates,
	onApprove,
	onDismiss,
	busyCandidateId
}: CandidateSectionProps) => (
	<View testID="tour-candidate-queue">
		<SectionEyebrow title="Review queue" count={candidates.length} tone="neutral" icon="inbox" />
		<Card padding="none" className="overflow-hidden py-1">
			{candidates.map((candidate, index) => (
				<Fragment key={candidate._id}>
					{index > 0 ? <SectionRowDivider /> : null}
					<CandidateRow
						candidate={candidate}
						isBusy={busyCandidateId === candidate._id}
						onApprove={onApprove}
						onDismiss={onDismiss}
					/>
				</Fragment>
			))}
		</Card>
	</View>
);
