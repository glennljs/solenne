import { Text, View } from "react-native";

import { Button } from "@/design/primitives";

import type {
	CreateTaskSheetCandidate,
	CreateTaskSheetItemDetail,
	CreateTaskSheetMessageContext,
} from "./CreateTaskSheetSession";

type CreateTaskSheetCandidateEvidenceProps = {
	record: CreateTaskSheetCandidate | CreateTaskSheetItemDetail;
	mode: "candidate" | "item";
	onViewFullEmail: () => void;
};

const getSourceLabel = (message: CreateTaskSheetMessageContext) =>
	message?.fromName ?? message?.subject ?? message?.fromAddress ?? null;

export const CreateTaskSheetCandidateEvidence = ({
	record,
	mode,
	onViewFullEmail,
}: CreateTaskSheetCandidateEvidenceProps) => {
	const message = record.message ?? null;
	const sourceLabel = getSourceLabel(message);
	const sourceEmail = message?.fromAddress ?? null;
	const confidenceScore =
		mode === "candidate" ? record.confidenceScore : undefined;

	if (
		confidenceScore === undefined &&
		record.evidenceText === undefined &&
		sourceLabel === null &&
		message === null
	) {
		return null;
	}

	return (
		<View className="gap-3">
			<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
				Extraction
			</Text>
			{confidenceScore !== undefined ? (
				<View className="gap-1">
					<Text className="text-espresso-75 font-body-medium text-[13px] leading-[18px]">
						{Math.round(confidenceScore * 100)}% confidence
					</Text>
					<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
						{confidenceScore >= 0.65
							? "The email was clear."
							: "The email was a bit ambiguous."}
					</Text>
				</View>
			) : null}

			{sourceLabel ? (
				<View className="gap-1">
					<Text className="text-espresso-50 font-body-medium text-[12px] leading-[16px]">
						Extracted from
					</Text>
					<Text className="text-espresso font-body-medium text-[13px] leading-[18px]">
						{sourceLabel}
					</Text>
					{sourceEmail ? (
						<Text
							className="text-espresso-50 font-mono text-[11px] leading-[15px]"
							numberOfLines={1}
						>
							{sourceEmail}
						</Text>
					) : null}
				</View>
			) : null}

			{record.evidenceText ? (
				<View className="border-l-2 border-sage/40 pl-3">
					<Text className="text-espresso-75 font-body text-[13px] leading-[19px]">
						{record.evidenceText}
					</Text>
				</View>
			) : null}

			{message ? (
				<View className="items-start">
					<Button size="sm" variant="accent" onPress={onViewFullEmail}>
						View full email
					</Button>
				</View>
			) : null}
		</View>
	);
};
