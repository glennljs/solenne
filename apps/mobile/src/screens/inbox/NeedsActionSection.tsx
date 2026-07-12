import { Feather } from "@expo/vector-icons";
import { groupDueItemsByMonth } from "@solenne/items";
import { Fragment, type ReactNode, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

import { InboxSection } from "./InboxSection";
import type { InboxItem } from "./inboxUtils";

type NeedsActionSectionProps = {
	needsAction: InboxItem[];
	laterNeedsAction: InboxItem[];
	renderRow: (item: InboxItem) => ReactNode;
};

export const NeedsActionSection = ({
	needsAction,
	laterNeedsAction,
	renderRow,
}: NeedsActionSectionProps) => {
	const hasLater = laterNeedsAction.length > 0;
	const hasNoNearActions = needsAction.length === 0;
	const [expanded, setExpanded] = useState(false);
	const laterGroups = useMemo(
		() => groupDueItemsByMonth(laterNeedsAction),
		[laterNeedsAction],
	);

	return (
		<InboxSection
			title="Needs action"
			count={needsAction.length + laterNeedsAction.length}
			tone="neutral"
			icon="clock"
			emptyMessage="Nothing needs action."
		>
			{needsAction.map(renderRow)}
			{hasLater && hasNoNearActions ? (
				<View className="px-4 py-3">
					<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
						No actions due in the next 7 days.
					</Text>
				</View>
			) : null}
			{hasLater ? (
				<Pressable
					accessibilityRole="button"
					accessibilityState={{ expanded }}
					onPress={() => setExpanded((current) => !current)}
					className="flex-row items-center justify-center gap-1.5 px-4 py-3 active:bg-surface-hover"
				>
					<Text className="text-espresso-50 font-body-medium text-[13px] leading-[18px]">
						{expanded
							? "Show fewer actions"
							: `Show ${laterNeedsAction.length} more action${
									laterNeedsAction.length === 1 ? "" : "s"
								}`}
					</Text>
					<Feather
						name={expanded ? "chevron-up" : "chevron-down"}
						size={14}
						color={solenneColors.espresso50}
					/>
				</Pressable>
			) : null}
			{hasLater && expanded
				? laterGroups.map((group) => (
						<Fragment key={group.key}>
							<View className="px-4 pt-3 pb-1">
								<Text className="text-espresso-50 font-mono-medium text-[10px] tracking-[0.6px] uppercase">
									{group.label}
								</Text>
							</View>
							{group.items.map(renderRow)}
						</Fragment>
					))
				: null}
		</InboxSection>
	);
};
