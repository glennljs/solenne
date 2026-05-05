import type { InboxItem } from "./inboxTypes";

const DAY_MS = 86_400_000;
const UPCOMING_WINDOW_DAYS = 7;
const DONE_WINDOW_DAYS = 14;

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

const dueBoundary = (item: InboxItem) => {
	if (item.dueAt === undefined) return undefined;
	return item.allDay ? getEndOfDay(item.dueAt) : item.dueAt;
};

const startBoundary = (item: InboxItem) => {
	if (item.startAt === undefined) return undefined;
	return item.allDay ? getEndOfDay(item.startAt) : item.startAt;
};

const isOpen = (item: InboxItem) =>
	item.status === "new" || item.status === "active";

export type InboxSections = {
	overdue: InboxItem[];
	needsAction: InboxItem[];
	upcomingEvents: InboxItem[];
	waitingOn: InboxItem[];
	done: InboxItem[];
};

export const groupItemsIntoSections = (
	items: InboxItem[],
	now = Date.now(),
): InboxSections => {
	const startOfToday = getStartOfDay(now);
	const needsActionDueEnd =
		startOfToday + (UPCOMING_WINDOW_DAYS + 1) * DAY_MS - 1;
	const upcomingEnd = now + UPCOMING_WINDOW_DAYS * DAY_MS;
	const doneCutoff = now - DONE_WINDOW_DAYS * DAY_MS;

	const overdue: InboxItem[] = [];
	const needsAction: InboxItem[] = [];
	const upcomingEvents: InboxItem[] = [];
	const waitingOn: InboxItem[] = [];
	const done: InboxItem[] = [];

	for (const item of items) {
		if (item.status === "dismissed") continue;
		if (item.actionability === "fyi" && isOpen(item)) {
			// FYI items don't need resolving; keep them out of the active queues.
			// They still surface through calendar and other contexts.
			if (item.startAt !== undefined) {
				const boundary = startBoundary(item)!;
				if (boundary >= now && boundary <= upcomingEnd) {
					upcomingEvents.push(item);
				}
			}
			continue;
		}

		if (item.status === "waiting") {
			waitingOn.push(item);
			continue;
		}

		if (item.status === "done") {
			const completedAt = item.completedAt ?? item.primaryDateAt;
			if (completedAt === undefined || completedAt >= doneCutoff) {
				done.push(item);
			}
			continue;
		}

		// Open item (status: new | active)
		const due = dueBoundary(item);
		if (due !== undefined) {
			if (due < now) {
				overdue.push(item);
			} else if (due <= needsActionDueEnd) {
				needsAction.push(item);
			}
			continue;
		}

		const start = startBoundary(item);
		if (start !== undefined) {
			if (start >= now && start <= upcomingEnd) {
				upcomingEvents.push(item);
			}
			// Past start-only items drop out of the active inbox entirely.
			continue;
		}

		needsAction.push(item);
	}

	overdue.sort(compareByDueAsc);
	needsAction.sort(compareByDueAsc);
	upcomingEvents.sort(compareByStartAsc);
	waitingOn.sort(compareByUrgencyAsc);
	done.sort(compareByCompletedDesc);

	return { overdue, needsAction, upcomingEvents, waitingOn, done };
};

const compareByDueAsc = (a: InboxItem, b: InboxItem) =>
	(a.dueAt ?? Number.POSITIVE_INFINITY) - (b.dueAt ?? Number.POSITIVE_INFINITY);

const compareByStartAsc = (a: InboxItem, b: InboxItem) =>
	(a.startAt ?? Number.POSITIVE_INFINITY) -
	(b.startAt ?? Number.POSITIVE_INFINITY);

const compareByUrgencyAsc = (a: InboxItem, b: InboxItem) => {
	const aDate = a.dueAt ?? a.startAt ?? Number.POSITIVE_INFINITY;
	const bDate = b.dueAt ?? b.startAt ?? Number.POSITIVE_INFINITY;
	return aDate - bDate;
};

const compareByCompletedDesc = (a: InboxItem, b: InboxItem) =>
	(b.completedAt ?? 0) - (a.completedAt ?? 0);

export const getDaysOverdue = (item: InboxItem, now = Date.now()) => {
	const boundary = dueBoundary(item);
	if (boundary === undefined) return 0;
	return Math.max(1, Math.ceil((now - boundary) / DAY_MS));
};

export const getDueSoonRelativeLabel = (
	item: InboxItem,
	now = Date.now(),
): string | null => {
	if (item.dueAt === undefined) return null;
	const startOfToday = getStartOfDay(now);
	const dueStartOfDay = getStartOfDay(item.dueAt);
	const diffDays = Math.round((dueStartOfDay - startOfToday) / DAY_MS);
	if (diffDays === 0) return "Due today";
	if (diffDays === 1) return "Due tomorrow";
	return null;
};

export const getCompletedRelativeLabel = (
	item: InboxItem,
	now = Date.now(),
): string | null => {
	const completedAt = item.completedAt;
	if (completedAt === undefined) return null;
	const startOfToday = getStartOfDay(now);
	const completedStartOfDay = getStartOfDay(completedAt);
	const diffDays = Math.round((startOfToday - completedStartOfDay) / DAY_MS);
	if (diffDays === 0) return "Completed today";
	if (diffDays === 1) return "Completed yesterday";
	return `Completed ${new Date(completedAt).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
	})}`;
};
