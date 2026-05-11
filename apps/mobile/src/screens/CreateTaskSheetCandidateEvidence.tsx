import { Text, View } from "react-native";

import type { CreateTaskSheetCandidate } from "./CreateTaskSheetSession";

type CreateTaskSheetCandidateEvidenceProps = {
	candidate: CreateTaskSheetCandidate;
};

export const CreateTaskSheetCandidateEvidence = ({
	candidate,
}: CreateTaskSheetCandidateEvidenceProps) => {
	if (
		candidate.confidenceScore === undefined &&
		candidate.evidenceText === undefined
	) {
		return null;
	}

	return (
		<View className="gap-2">
			<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
				Extraction
			</Text>
			{candidate.confidenceScore !== undefined ? (
				<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
					{Math.round(candidate.confidenceScore * 100)}% confidence
				</Text>
			) : null}
			{candidate.evidenceText ? (
				<Text className="text-espresso-75 font-body text-[13px] leading-[19px]">
					{candidate.evidenceText}
				</Text>
			) : null}
		</View>
	);
};
