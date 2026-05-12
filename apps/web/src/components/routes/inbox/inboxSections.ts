import {
	getCompletedRelativeLabel,
	getDaysOverdue,
	getDueSoonRelativeLabel,
	groupItemsIntoInboxSections,
	type InboxSections as SharedInboxSections,
} from "@solenne/items";
import type { InboxItem } from "./inboxTypes";

export type InboxSections = SharedInboxSections<InboxItem>;

export const groupItemsIntoSections = (
	items: InboxItem[],
	now = Date.now(),
): InboxSections => groupItemsIntoInboxSections(items, now);

export { getCompletedRelativeLabel, getDaysOverdue, getDueSoonRelativeLabel };
