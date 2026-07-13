import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import type { FunctionReturnType } from "convex/server";
import { Pressable, Text, View } from "react-native";

import type { api } from "@/convex/api";
import { IconButton, TypeBadge } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";

import { EmailStatusChip } from "./EmailStatusChip";

type EmailDetail = NonNullable<
	FunctionReturnType<typeof api.ingestion.getMessageForReview>
>;
type EmailCandidate = EmailDetail["candidates"][number];

type EmailCandidateRowProps = {
	candidate: EmailCandidate;
	isBusy?: boolean;
	// Session-scoped: true when this candidate came from the latest reprocess.
	isNew?: boolean;
	onApprove: (candidateId: Id<"extractionCandidates">) => void;
	onDismiss: (candidateId: Id<"extractionCandidates">) => void;
	onOpenCandidate: (candidate: EmailCandidate) => void;
	onOpenPromotedItem: (itemId: Id<"items">) => void;
};

const getConfidenceColor = (score: number) => {
	if (score >= 0.9) return solenneColors.sage;
	if (score >= 0.7) return solenneColors.typePayment;
	return solenneColors.stone;
};

export const EmailCandidateRow = ({
	candidate,
	isBusy = false,
	isNew = false,
	onApprove,
	onDismiss,
	onOpenCandidate,
	onOpenPromotedItem,
}: EmailCandidateRowProps) => {
	const isPending = candidate.status === "pendingReview";
	const promotedItemId =
		candidate.status === "promoted" ? candidate.promotedItemId : null;
	const displayRecord = candidate.promotedItem ?? candidate;
	const confidencePct =
		typeof candidate.confidenceScore === "number"
			? Math.round(candidate.confidenceScore * 100)
			: null;
	const statusMeta =
		candidate.status === "promoted"
			? { label: "Added", tone: "added" as const }
			: candidate.status === "dismissed"
				? { label: "Dismissed", tone: "dismissed" as const }
				: null;
	const fromAttachment = candidate.evidenceSource === "attachment";

	return (
		<View className="items-start flex-row gap-3 px-4 py-4">
			<Pressable
				accessibilityRole={isPending || promotedItemId ? "button" : undefined}
				className="flex-1 shrink gap-2"
				disabled={!isPending && !promotedItemId}
				onPress={() => {
					if (isPending) {
						onOpenCandidate(candidate);
					} else if (promotedItemId) {
						onOpenPromotedItem(promotedItemId);
					}
				}}
			>
				<View className="items-center flex-row flex-wrap gap-2">
					<TypeBadge itemType={displayRecord.itemType} />
					{isNew ? (
						<View
							className="rounded-full px-2 py-[2px]"
							style={{ backgroundColor: solenneColors.sage }}
						>
							<Text className="text-white font-body-medium text-[11px] leading-[15px]">
								New
							</Text>
						</View>
					) : null}
					{confidencePct !== null ? (
						<View className="items-center flex-row gap-1">
							<View
								className="rounded-full h-[6px] w-[6px]"
								style={{
									backgroundColor: getConfidenceColor(
										candidate.confidenceScore ?? 0,
									),
								}}
							/>
							<Text className="text-espresso-50 font-body text-[11px] leading-[15px]">
								{confidencePct}%
							</Text>
						</View>
					) : null}
					{fromAttachment ? (
						<View className="items-center flex-row gap-1 rounded-full bg-oat-light px-2 py-[2px]">
							<Feather
								name="paperclip"
								size={11}
								color={solenneColors.espresso75}
							/>
							<Text
								className="text-espresso-75 font-body text-[11px] leading-[15px] max-w-[140px]"
								numberOfLines={1}
							>
								{candidate.attachmentFilename ?? "Attachment"}
							</Text>
						</View>
					) : null}
					{statusMeta ? (
						<EmailStatusChip tone={statusMeta.tone} label={statusMeta.label} />
					) : null}
				</View>
				<Text className="text-espresso font-body-bold text-[14px] leading-[20px]">
					{displayRecord.title}
				</Text>
				{displayRecord.summary ? (
					<Text className="text-espresso-75 font-body text-[13px] leading-[19px]">
						{displayRecord.summary}
					</Text>
				) : null}
			</Pressable>
			{isPending ? (
				<View className="items-center flex-row shrink-0 gap-[6px] pt-1">
					<IconButton
						size="sm"
						variant="outline"
						accessibilityLabel="Add to calendar"
						disabled={isBusy}
						onPress={() => onApprove(candidate._id)}
					>
						<Feather name="check" size={15} color={solenneColors.sageDark} />
					</IconButton>
					<IconButton
						size="sm"
						variant="ghost"
						accessibilityLabel="Dismiss"
						disabled={isBusy}
						onPress={() => onDismiss(candidate._id)}
					>
						<Feather name="x" size={15} color={solenneColors.espresso50} />
					</IconButton>
				</View>
			) : null}
		</View>
	);
};
