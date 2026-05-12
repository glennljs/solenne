import type { Id } from "@convex/_generated/dataModel";
import { InboxItemRow } from "./InboxItemRow";
import { InboxSection } from "./InboxSection";
import {
	daysOverdue,
	formatCompletedLabel,
	formatRelativeDay,
	type GroupedItems,
	type InboxItem,
} from "./inboxUtils";
import type { QuickAction } from "./QuickActionButton";
import { RowMeta } from "./RowMeta";
import { UpcomingEventMeta } from "./UpcomingEventMeta";

type MobileInboxSectionsProps = {
	groups: GroupedItems;
	getAssigneeLabel: (item: { ownerUserId?: Id<"users"> }) => string | null;
	isMine: (item: { ownerUserId?: Id<"users"> }) => boolean;
	onOpenItem: (itemId: Id<"items">) => void;
	buildOpenActions: (itemId: Id<"items">) => QuickAction[];
	buildReopenActions: (itemId: Id<"items">) => QuickAction[];
};

export const MobileInboxSections = ({
	groups,
	getAssigneeLabel,
	isMine,
	onOpenItem,
	buildOpenActions,
	buildReopenActions,
}: MobileInboxSectionsProps) => (
	<>
		<InboxSection
			title="Overdue"
			count={groups.overdue.length}
			tone="alert"
			icon="alert-triangle"
			emptyMessage="Nothing overdue."
			testID="tour-inbox-sections"
		>
			{groups.overdue.map((item) => (
				<InboxItemRow
					key={item._id}
					item={item}
					assigneeLabel={getAssigneeLabel(item)}
					isMine={isMine(item)}
					onOpen={onOpenItem}
					meta={
						<>
							<RowMeta
								icon="calendar"
								tone="alert"
								label={formatRelativeDay(item.dueAt!)}
							/>
							<RowMeta
								icon="alert-circle"
								tone="alert"
								label={`${daysOverdue(item.dueAt!)}d overdue`}
							/>
						</>
					}
					actions={buildOpenActions(item._id)}
				/>
			))}
		</InboxSection>

		<InboxSection
			title="Needs action"
			count={groups.needsAction.length}
			tone="neutral"
			icon="clock"
			emptyMessage="Nothing needs action."
		>
			{groups.needsAction.map((item) => (
				<InboxItemRow
					key={item._id}
					item={item}
					assigneeLabel={getAssigneeLabel(item)}
					isMine={isMine(item)}
					onOpen={onOpenItem}
					meta={
						<RowMeta
							icon="calendar"
							label={item.dueAt ? formatRelativeDay(item.dueAt) : "No date"}
						/>
					}
					actions={buildOpenActions(item._id)}
				/>
			))}
		</InboxSection>

		<InboxSection
			title="Upcoming events"
			count={groups.upcomingEvents.length}
			tone="neutral"
			icon="calendar"
			emptyMessage="No events coming up."
		>
			{groups.upcomingEvents.map((item: InboxItem) => (
				<InboxItemRow
					key={item._id}
					item={item}
					assigneeLabel={getAssigneeLabel(item)}
					isMine={isMine(item)}
					onOpen={onOpenItem}
					meta={<UpcomingEventMeta item={item} />}
				/>
			))}
		</InboxSection>

		<InboxSection
			title="Waiting on"
			count={groups.waitingOn.length}
			tone="muted"
			icon="pause-circle"
			emptyMessage="Nothing blocked right now."
		>
			{groups.waitingOn.map((item) => (
				<InboxItemRow
					key={item._id}
					item={item}
					hideAssignee
					onOpen={onOpenItem}
					meta={
						<RowMeta
							icon="pause-circle"
							label={
								getAssigneeLabel(item)
									? `Waiting on ${getAssigneeLabel(item)}`
									: "Blocked"
							}
						/>
					}
					actions={buildReopenActions(item._id)}
				/>
			))}
		</InboxSection>

		{groups.done.length > 0 ? (
			<InboxSection
				title="Done"
				count={groups.done.length}
				tone="muted"
				icon="check-circle"
				emptyMessage="Nothing completed recently."
			>
				{groups.done.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						assigneeLabel={getAssigneeLabel(item)}
						isMine={isMine(item)}
						onOpen={onOpenItem}
						meta={
							<RowMeta
								icon="check-circle"
								label={formatCompletedLabel(item.completedAt)}
							/>
						}
						actions={buildReopenActions(item._id)}
					/>
				))}
			</InboxSection>
		) : null}
	</>
);
