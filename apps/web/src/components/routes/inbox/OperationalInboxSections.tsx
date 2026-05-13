import type { Id } from "@convex/_generated/dataModel";
import {
	AlertTriangle,
	Calendar,
	CalendarClock,
	CheckCircle2,
	PauseCircle,
} from "lucide-react";
import { formatItemDateLabel } from "@/lib/itemDates";
import { InboxItemRow, type InboxRowQuickAction } from "./InboxItemRow";
import { InboxSection } from "./InboxSection";
import {
	getCompletedRelativeLabel,
	getDaysOverdue,
	getDueSoonRelativeLabel,
	type InboxSections,
} from "./inboxSections";
import type { InboxItem } from "./inboxTypes";
import { UpcomingEventMeta } from "./UpcomingEventMeta";

type OperationalInboxSectionsProps = {
	sections: InboxSections;
	getAssigneeLabel: (item: InboxItem) => string | null;
	getWaitingOnLabel: (item: InboxItem) => string | null;
	getIsMine: (item: InboxItem) => boolean;
	onOpenItem: (itemId: Id<"items">) => void;
	onPrefetchItem: (itemId: Id<"items">) => void;
	buildOpenActions: (item: InboxItem) => InboxRowQuickAction[];
	buildReopenActions: (item: InboxItem) => InboxRowQuickAction[];
};

export const OperationalInboxSections = ({
	sections,
	getAssigneeLabel,
	getWaitingOnLabel,
	getIsMine,
	onOpenItem,
	onPrefetchItem,
	buildOpenActions,
	buildReopenActions,
}: OperationalInboxSectionsProps) => (
	<>
		<InboxSection
			title="Overdue"
			count={sections.overdue.length}
			tone="alert"
			icon={<AlertTriangle className="h-4 w-4" />}
			emptyMessage="Nothing overdue."
		>
			{sections.overdue.map((item) => (
				<InboxItemRow
					key={item._id}
					item={item}
					assigneeLabel={getAssigneeLabel(item)}
					isMine={getIsMine(item)}
					onOpenItem={onOpenItem}
					onPrefetchItem={onPrefetchItem}
					quickActions={buildOpenActions(item)}
				>
					<div className="flex items-center gap-2">
						<span className="flex items-center gap-1 text-xs text-type-deadline">
							<Calendar className="h-3 w-3" />
							{formatItemDateLabel(item) ?? "Past due"}
						</span>
						<span className="text-xs text-type-deadline/70">
							{getDaysOverdue(item)}d overdue
						</span>
					</div>
				</InboxItemRow>
			))}
		</InboxSection>

		<InboxSection
			title="Needs action"
			count={sections.needsAction.length}
			tone="neutral"
			icon={<CalendarClock className="h-4 w-4" />}
			emptyMessage="Nothing needs action."
		>
			{sections.needsAction.map((item) => {
				const relative = getDueSoonRelativeLabel(item);
				return (
					<InboxItemRow
						key={item._id}
						item={item}
						assigneeLabel={getAssigneeLabel(item)}
						isMine={getIsMine(item)}
						onOpenItem={onOpenItem}
						onPrefetchItem={onPrefetchItem}
						quickActions={buildOpenActions(item)}
					>
						<div className="flex items-center gap-2">
							<span
								className={`flex items-center gap-1 text-xs ${
									relative ? "text-solenne-amber" : "text-espresso-50"
								}`}
							>
								<Calendar className="h-3 w-3" />
								{relative ?? formatItemDateLabel(item) ?? "No date"}
							</span>
						</div>
					</InboxItemRow>
				);
			})}
		</InboxSection>

		<InboxSection
			title="Upcoming events"
			count={sections.upcomingEvents.length}
			tone="neutral"
			icon={<Calendar className="h-4 w-4" />}
			emptyMessage="No events coming up."
		>
			{sections.upcomingEvents.map((item) => (
				<InboxItemRow
					key={item._id}
					item={item}
					assigneeLabel={getAssigneeLabel(item)}
					isMine={getIsMine(item)}
					onOpenItem={onOpenItem}
					onPrefetchItem={onPrefetchItem}
				>
					<UpcomingEventMeta item={item} />
				</InboxItemRow>
			))}
		</InboxSection>

		<InboxSection
			title="Waiting on"
			count={sections.waitingOn.length}
			tone="muted"
			icon={<PauseCircle className="h-4 w-4" />}
			emptyMessage="Nothing blocked right now."
		>
			{sections.waitingOn.map((item) => {
				const waitingOnName = getWaitingOnLabel(item);
				const originalDate = formatItemDateLabel(item);
				return (
					<InboxItemRow
						key={item._id}
						item={item}
						assigneeLabel={null}
						onOpenItem={onOpenItem}
						onPrefetchItem={onPrefetchItem}
						quickActions={buildReopenActions(item)}
					>
						<div className="flex items-center gap-2">
							<span className="flex items-center gap-1 text-xs text-espresso-50">
								<PauseCircle className="h-3 w-3" />
								{waitingOnName ? `Waiting on ${waitingOnName}` : "Blocked"}
							</span>
							{originalDate ? (
								<span className="text-xs text-espresso-50">
									· {originalDate}
								</span>
							) : null}
						</div>
					</InboxItemRow>
				);
			})}
		</InboxSection>

		{sections.done.length > 0 ? (
			<InboxSection
				title="Done"
				count={sections.done.length}
				tone="muted"
				icon={<CheckCircle2 className="h-4 w-4" />}
				collapsible
				defaultCollapsed
			>
				{sections.done.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						assigneeLabel={getAssigneeLabel(item)}
						isMine={getIsMine(item)}
						onOpenItem={onOpenItem}
						onPrefetchItem={onPrefetchItem}
						quickActions={buildReopenActions(item)}
					>
						<div className="flex items-center gap-2">
							<span className="flex items-center gap-1 text-xs text-espresso-50">
								<CheckCircle2 className="h-3 w-3" />
								{getCompletedRelativeLabel(item) ?? "Completed"}
							</span>
						</div>
					</InboxItemRow>
				))}
			</InboxSection>
		) : null}
	</>
);
