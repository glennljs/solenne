import { getPrimaryDateAt } from "@/lib/itemDates";
import type { InboxItem } from "./inboxTypes";

export const UPCOMING_ITEMS_WINDOW_MS = 7 * 86_400_000;

const getStartOfDay = (timestamp: number) => {
	const date = new Date(timestamp);
	return new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate(),
	).getTime();
};

const getEndOfDay = (timestamp: number) => {
	const date = new Date(timestamp);
	return new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate(),
		23,
		59,
		59,
		999,
	).getTime();
};

export const getUpcomingItemsRange = (now = Date.now()) => {
	const rangeStart = getStartOfDay(now);
	return {
		rangeStart,
		rangeEnd: rangeStart + UPCOMING_ITEMS_WINDOW_MS - 1,
	};
};

export const isPast = (item: InboxItem) => {
	const timestamp = getPrimaryDateAt(item);
	if (timestamp === undefined) return false;
	const expiresAt = item.allDay ? getEndOfDay(timestamp) : timestamp;
	return expiresAt < Date.now();
};

export const isUpcoming = (item: InboxItem) => {
	const timestamp = getPrimaryDateAt(item);
	if (timestamp === undefined) return false;
	const expiresAt = item.allDay ? getEndOfDay(timestamp) : timestamp;
	return expiresAt >= Date.now();
};

export const getDaysOverdue = (item: InboxItem) => {
	const timestamp = getPrimaryDateAt(item);
	if (timestamp === undefined) return 0;
	const expiresAt = item.allDay ? getEndOfDay(timestamp) : timestamp;
	return Math.max(1, Math.ceil((Date.now() - expiresAt) / 86_400_000));
};
