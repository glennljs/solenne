import type { Id } from "@convex/_generated/dataModel";
import clsx from "clsx";
import { Fragment } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Card } from "@/design/primitives";
import { trackEvent } from "@/lib/analytics";

import { CandidateRow, type InboxCandidate } from "./CandidateRow";
import { isTypeBadgeItemType } from "./inboxUtils";
import { SectionEyebrow } from "./SectionEyebrow";
import { SectionRowDivider } from "./SectionRowDivider";

type CandidateSectionProps = {
	candidates: InboxCandidate[];
	filter: string;
	onFilterChange: (filter: string) => void;
	onOpen: (candidate: InboxCandidate) => void;
	onApprove: (candidateId: Id<"extractionCandidates">) => void;
	onDismiss: (candidateId: Id<"extractionCandidates">) => void;
	onKidPress?: (candidate: InboxCandidate) => void;
	busyCandidateId?: Id<"extractionCandidates"> | null;
};

export const CandidateSection = ({
	candidates,
	filter,
	onFilterChange,
	onOpen,
	onApprove,
	onDismiss,
	onKidPress,
	busyCandidateId,
}: CandidateSectionProps) => {
	const types = [
		"all",
		...new Set(candidates.map((candidate) => candidate.itemType)),
	];
	const filteredCandidates =
		filter === "all"
			? candidates
			: candidates.filter((candidate) => candidate.itemType === filter);

	const handleFilterChange = (nextFilter: string) => {
		onFilterChange(nextFilter);
		trackEvent("inbox_candidate_filter_changed", { filter: nextFilter });
	};

	return (
		<View className="gap-3" testID="tour-candidate-queue">
			<View className="gap-2">
				<SectionEyebrow
					title="Review queue"
					count={candidates.length}
					tone="neutral"
					icon="inbox"
				/>
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					className="-mx-1"
				>
					<View className="flex-row gap-2 px-1">
						{types.map((type) => {
							const selected = filter === type;
							const label =
								type === "all"
									? "All"
									: isTypeBadgeItemType(type)
										? type[0].toUpperCase() + type.slice(1)
										: type;

							return (
								<Pressable
									key={type}
									accessibilityRole="button"
									className={clsx(
										"rounded-full border px-3 py-[6px]",
										selected
											? "bg-sage border-sage"
											: "bg-oat-light border-oat-light",
									)}
									onPress={() => handleFilterChange(type)}
								>
									<Text
										className={clsx(
											"font-body-medium text-[13px] leading-[18px]",
											selected ? "text-surface" : "text-espresso-50",
										)}
									>
										{label}
									</Text>
								</Pressable>
							);
						})}
					</View>
				</ScrollView>
			</View>
			<Card padding="none" className="overflow-hidden py-1">
				{filteredCandidates.map((candidate, index) => (
					<Fragment key={candidate._id}>
						{index > 0 ? <SectionRowDivider /> : null}
						<CandidateRow
							candidate={candidate}
							isBusy={busyCandidateId === candidate._id}
							onOpen={onOpen}
							onApprove={onApprove}
							onDismiss={onDismiss}
							onKidPress={onKidPress}
						/>
					</Fragment>
				))}
			</Card>
		</View>
	);
};
