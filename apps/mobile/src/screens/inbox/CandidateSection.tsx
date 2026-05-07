import { Fragment } from "react";
import { View } from "react-native";

import { Card } from "@/design/primitives";
import type { DemoCandidate } from "@/demo/demoData";

import { CandidateRow } from "./CandidateRow";
import { SectionEyebrow } from "./SectionEyebrow";
import { SectionRowDivider } from "./SectionRowDivider";

type CandidateSectionProps = {
	candidates: DemoCandidate[];
};

export const CandidateSection = ({ candidates }: CandidateSectionProps) => (
	<View testID="tour-candidate-queue">
		<SectionEyebrow title="Review queue" count={candidates.length} tone="neutral" icon="inbox" />
		<Card padding="none" className="overflow-hidden py-1">
			{candidates.map((candidate, index) => (
				<Fragment key={candidate._id}>
					{index > 0 ? <SectionRowDivider /> : null}
					<CandidateRow candidate={candidate} />
				</Fragment>
			))}
		</Card>
	</View>
);
