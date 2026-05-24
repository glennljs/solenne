import { Feather } from "@expo/vector-icons";
import { groupEventsByMonth } from "@solenne/items";
import { Fragment, type ReactNode, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

import { InboxSection } from "./InboxSection";
import type { InboxItem } from "./inboxUtils";

type UpcomingEventsSectionProps = {
	upcomingEvents: InboxItem[];
	laterEvents: InboxItem[];
	renderRow: (item: InboxItem) => ReactNode;
};

export const UpcomingEventsSection = ({
	upcomingEvents,
	laterEvents,
	renderRow,
}: UpcomingEventsSectionProps) => {
	const hasLater = laterEvents.length > 0;
	const hasNoNearEvents = upcomingEvents.length === 0;
	const [expanded, setExpanded] = useState(false);
	const laterGroups = useMemo(
		() => groupEventsByMonth(laterEvents),
		[laterEvents],
	);

	return (
		<InboxSection
			title="Upcoming events"
			count={upcomingEvents.length + laterEvents.length}
			tone="neutral"
			icon="calendar"
			emptyMessage="No events coming up."
		>
			{upcomingEvents.map(renderRow)}
			{hasLater && hasNoNearEvents ? (
				<View className="px-4 py-3">
					<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
						No events in the next 7 days.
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
							? "Show fewer events"
							: `Show ${laterEvents.length} more event${
									laterEvents.length === 1 ? "" : "s"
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
