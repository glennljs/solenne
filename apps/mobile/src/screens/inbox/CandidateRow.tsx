import { Pressable, Text, View } from "react-native";

import { TypeBadge } from "@/design/primitives";
import { getTypeDotColor, formatRelativeDay, messagesById } from "./inboxUtils";
import type { DemoCandidate } from "@/demo/demoData";

import { QuickActionButton } from "./QuickActionButton";
import { RowMeta } from "./RowMeta";

type CandidateRowProps = {
	candidate: DemoCandidate;
};

export const CandidateRow = ({ candidate }: CandidateRowProps) => {
	const message = messagesById.get(candidate.messageId);
	const sender = message?.fromName ?? message?.fromAddress ?? "Email";
	const dateLabel = candidate.dueAt ? formatRelativeDay(candidate.dueAt) : null;

	return (
		<View className="items-center flex-row gap-3 px-3 py-3">
			<View
				className="self-center rounded-full shrink-0 h-[10px] w-[10px]"
				style={{ backgroundColor: getTypeDotColor(candidate.itemType) }}
			/>
			<Pressable accessibilityRole="button" className="flex-1 shrink gap-1">
				<View className="items-center flex-row gap-2">
					<Text className="text-espresso shrink font-body-medium text-[14px] leading-[20px]" numberOfLines={1}>
						{candidate.title}
					</Text>
					<TypeBadge itemType={candidate.itemType} />
				</View>
				<View className="items-center flex-row flex-wrap gap-2">
					<RowMeta icon="mail" label={sender} />
					{dateLabel ? <RowMeta icon="calendar" label={dateLabel} /> : null}
				</View>
			</Pressable>
			<View className="flex-row">
				<QuickActionButton icon="check" label="Approve" tone="success" />
				<QuickActionButton icon="x" label="Dismiss" />
			</View>
		</View>
	);
};
