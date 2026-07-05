import type { Id } from "@convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import { Pressable, Text, View } from "react-native";
import type { api } from "@/convex/api";
import { TypeBadge } from "@/design/primitives";
import { useKidTags } from "@/lib/kidTags";
import { KidTagChip } from "@/screens/KidTagChip";

import {
	formatRelativeDay,
	getTypeDotColor,
	isTypeBadgeItemType,
} from "./inboxUtils";
import { QuickActionButton } from "./QuickActionButton";
import { RowMeta } from "./RowMeta";

export type InboxCandidate = FunctionReturnType<
	typeof api.ingestion.listCandidatesByHousehold
>[number];

type CandidateRowProps = {
	candidate: InboxCandidate;
	onOpen: (candidate: InboxCandidate) => void;
	onApprove: (candidateId: Id<"extractionCandidates">) => void;
	onDismiss: (candidateId: Id<"extractionCandidates">) => void;
	// Pre-approval kid correction: tapping the chip opens the kid picker.
	onKidPress?: (candidate: InboxCandidate) => void;
	isBusy?: boolean;
};

export const CandidateRow = ({
	candidate,
	onOpen,
	onApprove,
	onDismiss,
	onKidPress,
	isBusy = false,
}: CandidateRowProps) => {
	const { kidById } = useKidTags();
	const kid = candidate.kidId ? kidById.get(candidate.kidId) : undefined;
	const message = candidate.message;
	const sender = message?.fromName ?? message?.fromAddress ?? "Email";
	const dateLabel = candidate.startAt
		? formatRelativeDay(candidate.startAt)
		: candidate.dueAt
			? formatRelativeDay(candidate.dueAt)
			: candidate.allDay
				? "All day"
				: null;
	const itemType = isTypeBadgeItemType(candidate.itemType)
		? candidate.itemType
		: "other";
	const fromAttachment = candidate.evidenceSource === "attachment";

	return (
		<View className="items-center flex-row gap-3 px-3 py-3">
			<View
				className="self-center rounded-full shrink-0 h-[10px] w-[10px]"
				style={{ backgroundColor: getTypeDotColor(itemType) }}
			/>
			<Pressable
				accessibilityRole="button"
				className="flex-1 shrink gap-1"
				onPress={() => onOpen(candidate)}
			>
				<View className="items-center flex-row gap-2">
					<Text
						className="text-espresso shrink font-body-medium text-[14px] leading-[20px]"
						numberOfLines={1}
					>
						{candidate.title}
					</Text>
					<TypeBadge itemType={itemType} />
				</View>
				<View className="items-center flex-row flex-wrap gap-2">
					{kid ? (
						<KidTagChip
							kid={kid}
							onPress={onKidPress ? () => onKidPress(candidate) : undefined}
						/>
					) : null}
					<RowMeta icon="mail" label={sender} />
					{dateLabel ? <RowMeta icon="calendar" label={dateLabel} /> : null}
					{fromAttachment ? (
						<RowMeta
							icon="paperclip"
							label={candidate.attachmentFilename ?? "Attachment"}
						/>
					) : null}
				</View>
			</Pressable>
			<View className="flex-row">
				<QuickActionButton
					icon="check"
					label="Approve"
					tone="success"
					disabled={isBusy}
					onPress={() => onApprove(candidate._id)}
				/>
				<QuickActionButton
					icon="x"
					label="Dismiss"
					disabled={isBusy}
					onPress={() => onDismiss(candidate._id)}
				/>
			</View>
		</View>
	);
};
