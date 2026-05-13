import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import type { FunctionReturnType } from "convex/server";
import { Fragment } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import type { api } from "@/convex/api";
import { fontFamilies } from "@/design/fonts";
import { Card } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";

import { EmailCandidateRow } from "./EmailCandidateRow";
import { EmailExtractionFeedback } from "./EmailExtractionFeedback";

type EmailDetail = NonNullable<
	FunctionReturnType<typeof api.ingestion.getMessageForReview>
>;

type EmailCandidatesSectionProps = {
	messageId: Id<"messages">;
	candidates: EmailDetail["candidates"];
	extractionRun: EmailDetail["extractionRun"];
	isExtractionProcessing: boolean;
	missedExtractionFeedbackSubmitted: boolean;
	inflightCandidateId: Id<"extractionCandidates"> | null;
	onApproveCandidate: (candidateId: Id<"extractionCandidates">) => void;
	onDismissCandidate: (candidateId: Id<"extractionCandidates">) => void;
	onReviewCandidate: (candidate: EmailDetail["candidates"][number]) => void;
	onOpenPromotedItem: (itemId: Id<"items">) => void;
};

type NoExtractionReason = NonNullable<
	EmailDetail["extractionRun"]
>["noExtractionReason"];

const NO_EXTRACTION_REASON_LABELS: Record<
	NonNullable<NoExtractionReason>,
	string
> = {
	no_relevance_found: "Email did not look relevant to household planning.",
	no_actionable_items_found: "No actionable household items found.",
	insufficient_content: "Not enough email content to extract items.",
	unclear_or_ambiguous: "No clear household items found.",
	no_candidates_found: "No extractable items found.",
	other: "No extractable items found.",
};

const getNoExtractionReasonLabel = (reason: NoExtractionReason | undefined) => {
	if (!reason) return "No extractable items found.";
	return NO_EXTRACTION_REASON_LABELS[reason] ?? "No extractable items found.";
};

export const EmailCandidatesSection = ({
	messageId,
	candidates,
	extractionRun,
	isExtractionProcessing,
	missedExtractionFeedbackSubmitted,
	inflightCandidateId,
	onApproveCandidate,
	onDismissCandidate,
	onReviewCandidate,
	onOpenPromotedItem,
}: EmailCandidatesSectionProps) => {
	if (candidates.length === 0) {
		if (isExtractionProcessing) {
			return (
				<View
					className="rounded-lg border border-dashed gap-2 px-4 py-4"
					style={{ borderColor: mixColor(solenneColors.stone, 0.5) }}
				>
					<View className="items-center flex-row gap-2">
						<ActivityIndicator size="small" color={solenneColors.typePayment} />
						<Text
							style={[{ fontFamily: fontFamilies.bodyMedium }]}
							className="text-espresso-75 text-[13px] leading-[18px]"
						>
							Processing email...
						</Text>
					</View>
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-50 text-[12px] leading-[16px]"
					>
						Solenne is checking this email for household items.
					</Text>
				</View>
			);
		}
		return (
			<View
				className="rounded-lg border border-dashed gap-4 px-4 py-4"
				style={{ borderColor: mixColor(solenneColors.stone, 0.5) }}
			>
				<Text
					style={[{ fontFamily: fontFamilies.bodyRegular }]}
					className="text-espresso-50 text-[13px] leading-[18px]"
				>
					{getNoExtractionReasonLabel(extractionRun?.noExtractionReason)}
				</Text>
				<EmailExtractionFeedback
					messageId={messageId}
					alreadySubmitted={missedExtractionFeedbackSubmitted}
				/>
			</View>
		);
	}

	return (
		<View>
			<View className="items-center flex-row gap-2 pb-2 px-1">
				<Feather name="star" size={13} color={solenneColors.sage} />
				<Text
					style={[{ fontFamily: fontFamilies.bodyBold }]}
					className="text-espresso-75 text-[11px] tracking-[1.4px] uppercase"
				>
					Extracted items
				</Text>
				<View className="items-center justify-center rounded-full bg-oat-light min-w-5 h-5 px-[6px]">
					<Text className="text-espresso-75 font-body-medium text-[11px] leading-[14px]">
						{candidates.length}
					</Text>
				</View>
			</View>
			<Card padding="none" className="overflow-hidden">
				{candidates.map((candidate, index) => (
					<Fragment key={candidate._id}>
						{index > 0 ? (
							<View
								className="bg-oat mx-4"
								style={{ height: StyleSheet.hairlineWidth }}
							/>
						) : null}
						<EmailCandidateRow
							candidate={candidate}
							isBusy={inflightCandidateId === candidate._id}
							onApprove={onApproveCandidate}
							onDismiss={onDismissCandidate}
							onOpenCandidate={onReviewCandidate}
							onOpenPromotedItem={onOpenPromotedItem}
						/>
					</Fragment>
				))}
			</Card>
		</View>
	);
};
