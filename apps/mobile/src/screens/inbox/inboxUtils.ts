import type { Id } from "@convex/_generated/dataModel";
import {
	formatCompletedLabel,
	formatRelativeDay,
	formatTime,
	getDaysOverdue,
	getItemType,
	groupItemsIntoInboxSections,
	type InboxItemLike,
	type InboxItemStatus,
	type InboxSections,
	type ItemType,
	isItemType,
} from "@solenne/items";
import { solenneColors } from "@/design/tokens";

export type { InboxItemStatus };

export type InboxItem = InboxItemLike<Id<"items">, Id<"users">> & {
	type: ItemType;
};

export type GroupedItems = InboxSections<InboxItem>;

type ForwardingInboxReceiptState =
	| {
			lastReceivedAt?: number;
	  }
	| null
	| undefined;

export const hasReceivedForwardedEmail = (
	forwardingInbox: ForwardingInboxReceiptState,
) => forwardingInbox?.lastReceivedAt !== undefined;

export const groupItems = (
	items: InboxItem[],
	now = Date.now(),
): GroupedItems => groupItemsIntoInboxSections(items, now);

export { formatCompletedLabel, formatRelativeDay, formatTime };

export const daysOverdue = (timestamp: number) =>
	getDaysOverdue({ dueAt: timestamp });

export const typeDotColors: Record<ItemType, string> = {
	task: solenneColors.typeTask,
	event: solenneColors.typeEvent,
	deadline: solenneColors.typeDeadline,
	payment: solenneColors.typePayment,
	form: solenneColors.typeForm,
	pickup: solenneColors.typePickup,
	bring: solenneColors.typeBring,
	fyi: solenneColors.typeFyi,
	other: solenneColors.stone,
};

export const getTypeDotColor = (type: ItemType) => typeDotColors[type];

export const isTypeBadgeItemType = isItemType;

export const getInboxItemType = getItemType;
