import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

import { Card } from "@/design/primitives";
import { solenneSpacing } from "@/design/tokens";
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
		<Card padding="none" style={styles.listCard}>
			{candidates.map((candidate, index) => (
				<Fragment key={candidate._id}>
					{index > 0 ? <SectionRowDivider /> : null}
					<CandidateRow candidate={candidate} />
				</Fragment>
			))}
		</Card>
	</View>
);

const styles = StyleSheet.create({
	listCard: {
		overflow: "hidden",
		paddingVertical: solenneSpacing[1]
	}
});
