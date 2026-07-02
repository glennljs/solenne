import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { EmptyState } from "@solenne/ui";
import { Calendar, CheckCircle2, Search } from "lucide-react";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { formatItemDateLabel } from "@/lib/itemDates";
import { InboxItemRow } from "./InboxItemRow";
import { InboxSection } from "./InboxSection";
import type { InboxItem } from "./inboxTypes";

type InboxSearchResultsProps = {
	householdId: Id<"households">;
	searchText: string;
	getAssigneeLabel: (item: InboxItem) => string | null;
	getIsMine: (item: InboxItem) => boolean;
	onOpenItem: (itemId: Id<"items">) => void;
	onPrefetchItem: (itemId: Id<"items">) => void;
};

export const InboxSearchResults = ({
	householdId,
	searchText,
	getAssigneeLabel,
	getIsMine,
	onOpenItem,
	onPrefetchItem,
}: InboxSearchResultsProps) => {
	const results = useQuery(api.items.searchByTitle, {
		householdId,
		text: searchText,
	});

	if (results === undefined) return null;

	if (results.length === 0) {
		return (
			<EmptyState
				title="No matching items"
				description={`Nothing in your inbox matches "${searchText}".`}
			/>
		);
	}

	const items = results as InboxItem[];

	return (
		<InboxSection
			title="Search results"
			count={items.length}
			icon={<Search className="h-4 w-4" />}
		>
			{items.map((item) => (
				<InboxItemRow
					key={item._id}
					item={item}
					assigneeLabel={getAssigneeLabel(item)}
					isMine={getIsMine(item)}
					onOpenItem={onOpenItem}
					onPrefetchItem={onPrefetchItem}
				>
					<div className="flex items-center gap-2">
						{item.status === "done" ? (
							<span className="flex items-center gap-1 text-espresso-50 text-xs">
								<CheckCircle2 className="h-3 w-3" />
								Completed
							</span>
						) : (
							<span className="flex items-center gap-1 text-espresso-50 text-xs">
								<Calendar className="h-3 w-3" />
								{formatItemDateLabel(item) ?? "No date"}
							</span>
						)}
					</div>
				</InboxItemRow>
			))}
		</InboxSection>
	);
};
