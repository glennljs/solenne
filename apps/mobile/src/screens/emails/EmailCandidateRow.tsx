import { Feather } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { IconButton, TypeBadge } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";

import type { CandidateView } from "./data";
import { EmailStatusChip } from "./EmailStatusChip";

type EmailCandidateRowProps = {
	candidate: CandidateView;
};

export const EmailCandidateRow = ({ candidate }: EmailCandidateRowProps) => {
	const isPending = candidate.status === "pendingReview";
	const statusMeta =
		candidate.status === "promoted"
			? { label: "Added", tone: "added" as const }
			: candidate.status === "dismissed"
				? { label: "Dismissed", tone: "dismissed" as const }
				: null;

	return (
		<View className="items-start flex-row gap-3 px-4 py-4">
			<View className="flex-1 shrink gap-2">
				<View className="items-center flex-row flex-wrap gap-2">
					<TypeBadge itemType={candidate.itemType} />
					{statusMeta ? (
						<EmailStatusChip tone={statusMeta.tone} label={statusMeta.label} />
					) : null}
				</View>
				<Text className="text-espresso font-body-bold text-[14px] leading-[20px]">
					{candidate.title}
				</Text>
				{candidate.summary ? (
					<Text className="text-espresso-75 font-body text-[13px] leading-[19px]">
						{candidate.summary}
					</Text>
				) : null}
			</View>
			{isPending ? (
				<View className="items-center flex-row shrink-0 gap-[6px] pt-1">
					<IconButton size="sm" variant="outline" accessibilityLabel="Add to calendar">
						<Feather name="check" size={15} color={solenneColors.sageDark} />
					</IconButton>
					<IconButton size="sm" variant="ghost" accessibilityLabel="Dismiss">
						<Feather name="x" size={15} color={solenneColors.espresso50} />
					</IconButton>
				</View>
			) : null}
		</View>
	);
};
