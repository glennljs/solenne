import type { Id } from "@convex/_generated/dataModel";
import { Calendar, Clock } from "lucide-react";
import { formatItemDateLabel } from "@/lib/itemDates";
import { InboxItemRow } from "./InboxItemRow";
import type { AssigneeLabelGetter, InboxItem } from "./inboxTypes";

type UpcomingItemsProps = {
	items: InboxItem[];
	onOpenItem: (itemId: Id<"items">) => void;
	onPrefetchItem?: (itemId: Id<"items">) => void;
	getAssigneeLabel: AssigneeLabelGetter;
};

export const UpcomingItems = ({
	items,
	onOpenItem,
	onPrefetchItem,
	getAssigneeLabel,
}: UpcomingItemsProps) => (
	<div className="overflow-hidden rounded-xl border border-oat bg-surface">
		<div className="border-b border-oat px-5 py-4">
			<h2 className="m-0 font-display text-base font-medium text-espresso">
				Upcoming
			</h2>
			<p className="m-0 mt-0.5 text-xs text-espresso-50">Next 7 days</p>
		</div>

		<div className="divide-y divide-oat">
			{items.length === 0 ? (
				<div className="px-5 py-6">
					<p className="m-0 text-sm text-espresso-50">No upcoming items.</p>
				</div>
			) : (
				items.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						assigneeLabel={getAssigneeLabel(item)}
						onOpenItem={onOpenItem}
						onPrefetchItem={onPrefetchItem}
					>
						<div className="mt-0.5 flex items-center gap-2">
							<span className="flex items-center gap-1 text-xs text-espresso-50">
								<Calendar className="h-3 w-3" />
								{formatItemDateLabel(item) ?? "Any time"}
							</span>
							{item.startAt && !item.allDay ? (
								<span className="flex items-center gap-1 text-xs text-espresso-50">
									<Clock className="h-3 w-3" />
									{new Date(item.startAt).toLocaleTimeString("en-US", {
										hour: "numeric",
										minute: "2-digit",
									})}
								</span>
							) : null}
						</div>
					</InboxItemRow>
				))
			)}
		</div>
	</div>
);
