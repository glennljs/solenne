import type { Id } from "@convex/_generated/dataModel";
import { AlertTriangle, Calendar } from "lucide-react";
import { formatItemDateLabel } from "@/lib/itemDates";
import { InboxItemRow } from "./InboxItemRow";
import { getDaysOverdue } from "./inboxDates";
import type { AssigneeLabelGetter, InboxItem } from "./inboxTypes";

type OverdueItemsProps = {
	items: InboxItem[];
	onOpenItem: (itemId: Id<"items">) => void;
	onPrefetchItem?: (itemId: Id<"items">) => void;
	getAssigneeLabel: AssigneeLabelGetter;
};

export const OverdueItems = ({
	items,
	onOpenItem,
	onPrefetchItem,
	getAssigneeLabel,
}: OverdueItemsProps) => {
	if (items.length === 0) return null;

	return (
		<div className="overflow-hidden rounded-xl border border-type-deadline/25 bg-surface">
			<div className="rounded-t-xl border-b border-type-deadline/15 bg-type-deadline/[0.04] px-5 py-4">
				<div className="flex items-center gap-2">
					<AlertTriangle className="h-4 w-4 text-type-deadline" />
					<h2 className="m-0 font-display text-base font-medium text-espresso">
						Overdue
					</h2>
					<span className="ml-auto rounded-full bg-type-deadline/12 px-2 py-0.5 text-xs font-medium text-type-deadline">
						{items.length}
					</span>
				</div>
				<p className="m-0 ml-6 mt-0.5 text-xs text-espresso-50">
					Needs attention
				</p>
			</div>

			<div className="divide-y divide-oat">
				{items.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						assigneeLabel={getAssigneeLabel(item)}
						onOpenItem={onOpenItem}
						onPrefetchItem={onPrefetchItem}
					>
						<div className="mt-0.5 flex items-center gap-2">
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
			</div>
		</div>
	);
};
