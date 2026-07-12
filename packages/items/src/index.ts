import { DAY_MS, UPCOMING_WINDOW_DAYS } from "@solenne/constants";

export { DAY_MS, UPCOMING_WINDOW_DAYS };

export const ITEM_TYPE_ORDER = [
	"task",
	"event",
	"deadline",
	"payment",
	"form",
	"pickup",
	"bring",
	"fyi",
	"other",
] as const;

export type ItemType = (typeof ITEM_TYPE_ORDER)[number];

export const CALENDAR_LEGEND_ITEM_TYPES = [
	"task",
	"event",
	"deadline",
	"payment",
	"form",
	"pickup",
	"bring",
	"fyi",
] as const satisfies readonly ItemType[];

export const PLANNING_ITEM_TYPE_OPTIONS = [
	{ value: "task", label: "Task" },
	{ value: "event", label: "Event" },
	{ value: "deadline", label: "Deadline" },
	{ value: "payment", label: "Payment" },
	{ value: "form", label: "Form" },
	{ value: "pickup", label: "Pickup" },
	{ value: "bring", label: "Bring" },
	{ value: "other", label: "Other" },
] as const satisfies readonly { value: ItemType; label: string }[];

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
	task: "Task",
	event: "Event",
	deadline: "Deadline",
	payment: "Payment",
	form: "Form",
	pickup: "Pickup",
	bring: "Bring",
	fyi: "FYI",
	other: "Other",
};

export const isItemType = (value: string): value is ItemType =>
	ITEM_TYPE_ORDER.includes(value as ItemType);

export const getItemType = (type: string): ItemType =>
	isItemType(type) ? type : "other";

export const getItemTypeLabel = (type: string) =>
	ITEM_TYPE_LABELS[getItemType(type)];

export type PrimaryDateLike = {
	primaryDateAt?: number;
	startAt?: number;
	dueAt?: number;
};

export type ItemDateDisplayLike = PrimaryDateLike & {
	endAt?: number;
	allDay?: boolean;
};

export const DONE_WINDOW_DAYS = 14;

export const getStartOfDay = (timestamp: number) => {
	const date = new Date(timestamp);
	return new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate(),
	).getTime();
};

export const getEndOfDay = (timestamp: number) => {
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

export const getPrimaryDateAt = (item: PrimaryDateLike): number | undefined =>
	item.primaryDateAt ?? item.startAt ?? item.dueAt;

export const compareByPrimaryDate = (a: PrimaryDateLike, b: PrimaryDateLike) =>
	(getPrimaryDateAt(a) ?? Number.POSITIVE_INFINITY) -
	(getPrimaryDateAt(b) ?? Number.POSITIVE_INFINITY);

const formatDateTime = (timestamp: number, allDay?: boolean) => {
	const date = new Date(timestamp);
	if (allDay) {
		return date.toLocaleDateString("en-US", {
			weekday: "short",
			month: "short",
			day: "numeric",
		});
	}
	return date.toLocaleString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
};

export const formatItemDateLabel = (
	item: ItemDateDisplayLike,
): string | null => {
	if (item.startAt !== undefined) {
		if (item.endAt !== undefined) {
			return `${formatDateTime(item.startAt, item.allDay)} - ${formatDateTime(item.endAt, item.allDay)}`;
		}
		return formatDateTime(item.startAt, item.allDay);
	}
	if (item.dueAt !== undefined) {
		return `Due ${formatDateTime(item.dueAt, item.allDay)}`;
	}
	return null;
};

export const formatRelativeDay = (
	timestamp: number,
	prefix?: string,
	now = Date.now(),
): string => {
	const diff = Math.round((getStartOfDay(timestamp) - getStartOfDay(now)) / DAY_MS);
	const withPrefix = (label: string) => (prefix ? `${prefix} ${label}` : label);
	if (diff === 0) return "Today";
	if (diff === 1) return "Tomorrow";
	if (diff === -1) return "Yesterday";
	if (diff > 1 && diff <= 6) {
		return withPrefix(
			new Date(timestamp).toLocaleDateString("en-US", { weekday: "long" }),
		);
	}
	return withPrefix(
		new Date(timestamp).toLocaleDateString("en-US", {
			month: "short",
			day: "numeric",
		}),
	);
};

export const formatTime = (timestamp: number) =>
	new Date(timestamp).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit",
	});

export const formatCompletedLabel = (timestamp?: number, now = Date.now()) => {
	if (timestamp === undefined) return "Completed";
	const diff = Math.round((getStartOfDay(now) - getStartOfDay(timestamp)) / DAY_MS);
	if (diff === 0) return "Completed today";
	if (diff === 1) return "Completed yesterday";
	return `Completed ${new Date(timestamp).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
	})}`;
};

export type InboxItemStatus =
	| "new"
	| "active"
	| "done"
	| "dismissed";

export type InboxItemLike<TItemId = string, TUserId = string> = {
	_id: TItemId;
	actionability: "action" | "fyi";
	type: string;
	title: string;
	summary?: string;
	location?: string;
	primaryDateAt?: number;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	status: InboxItemStatus;
	ownerUserId?: TUserId;
	kidId?: string;
	completedAt?: number;
};

export type InboxSections<TItem extends InboxItemLike> = {
	overdue: TItem[];
	needsAction: TItem[];
	laterNeedsAction: TItem[];
	upcomingEvents: TItem[];
	laterEvents: TItem[];
	done: TItem[];
};

const isOpenInboxItem = (item: InboxItemLike) =>
	item.status === "new" || item.status === "active";

const dueBoundary = (item: Pick<InboxItemLike, "dueAt" | "allDay">) => {
	if (item.dueAt === undefined) return undefined;
	return item.allDay ? getEndOfDay(item.dueAt) : item.dueAt;
};

const startBoundary = (item: Pick<InboxItemLike, "startAt" | "allDay">) => {
	if (item.startAt === undefined) return undefined;
	return item.allDay ? getEndOfDay(item.startAt) : item.startAt;
};

export const groupItemsIntoInboxSections = <TItem extends InboxItemLike>(
	items: TItem[],
	now = Date.now(),
): InboxSections<TItem> => {
	const startOfToday = getStartOfDay(now);
	const needsActionDueEnd =
		startOfToday + (UPCOMING_WINDOW_DAYS + 1) * DAY_MS - 1;
	const upcomingEnd = now + UPCOMING_WINDOW_DAYS * DAY_MS;
	const doneCutoff = now - DONE_WINDOW_DAYS * DAY_MS;

	const overdue: TItem[] = [];
	const needsAction: TItem[] = [];
	const laterNeedsAction: TItem[] = [];
	const upcomingEvents: TItem[] = [];
	const laterEvents: TItem[] = [];
	const done: TItem[] = [];

	for (const item of items) {
		if (item.status === "dismissed") continue;
		if (item.actionability === "fyi" && isOpenInboxItem(item)) {
			const start = startBoundary(item);
			if (start !== undefined && start >= now) {
				(start <= upcomingEnd ? upcomingEvents : laterEvents).push(item);
			}
			continue;
		}

		if (item.status === "done") {
			const completedAt = item.completedAt ?? item.primaryDateAt;
			if (completedAt === undefined || completedAt >= doneCutoff) {
				done.push(item);
			}
			continue;
		}

		const due = dueBoundary(item);
		if (due !== undefined) {
			if (due < now) {
				overdue.push(item);
			} else if (due <= needsActionDueEnd) {
				needsAction.push(item);
			} else {
				laterNeedsAction.push(item);
			}
			continue;
		}

		const start = startBoundary(item);
		if (start !== undefined) {
			if (start >= now) {
				(start <= upcomingEnd ? upcomingEvents : laterEvents).push(item);
			}
			continue;
		}

		needsAction.push(item);
	}

	overdue.sort(compareByDueAsc);
	needsAction.sort(compareByDueAsc);
	laterNeedsAction.sort(compareByDueAsc);
	upcomingEvents.sort(compareByStartAsc);
	laterEvents.sort(compareByStartAsc);
	done.sort(compareByCompletedDesc);

	return {
		overdue,
		needsAction,
		laterNeedsAction,
		upcomingEvents,
		laterEvents,
		done,
	};
};

export type DatedItemGroup<TItem> = {
	key: string;
	label: string;
	items: TItem[];
};

/**
 * Groups date-bearing items into chronological month buckets for scannable
 * "later" lists. Assumes `items` is already sorted ascending by start; the
 * resulting groups preserve that order. The year is appended to the label only
 * when it differs from the current year.
 */
export const groupEventsByMonth = <TItem extends { startAt?: number }>(
	items: TItem[],
	now = Date.now(),
): DatedItemGroup<TItem>[] =>
	groupDatedItemsByMonth(items, (item) => item.startAt, now);

export const groupDueItemsByMonth = <TItem extends { dueAt?: number }>(
	items: TItem[],
	now = Date.now(),
): DatedItemGroup<TItem>[] =>
	groupDatedItemsByMonth(items, (item) => item.dueAt, now);

const groupDatedItemsByMonth = <TItem>(
	items: TItem[],
	getDateAt: (item: TItem) => number | undefined,
	now: number,
): DatedItemGroup<TItem>[] => {
	const currentYear = new Date(now).getFullYear();
	const groups: DatedItemGroup<TItem>[] = [];
	const byKey = new Map<string, DatedItemGroup<TItem>>();
	for (const item of items) {
		const dateAt = getDateAt(item);
		if (dateAt === undefined) continue;
		const date = new Date(dateAt);
		const key = `${date.getFullYear()}-${date.getMonth()}`;
		let group = byKey.get(key);
		if (group === undefined) {
			const label = date.toLocaleDateString("en-US", {
				month: "long",
				...(date.getFullYear() === currentYear ? {} : { year: "numeric" }),
			});
			group = { key, label, items: [] };
			byKey.set(key, group);
			groups.push(group);
		}
		group.items.push(item);
	}
	return groups;
};

const compareByDueAsc = <TItem extends InboxItemLike>(a: TItem, b: TItem) =>
	(a.dueAt ?? Number.POSITIVE_INFINITY) - (b.dueAt ?? Number.POSITIVE_INFINITY);

const compareByStartAsc = <TItem extends InboxItemLike>(a: TItem, b: TItem) =>
	(a.startAt ?? Number.POSITIVE_INFINITY) -
	(b.startAt ?? Number.POSITIVE_INFINITY);

const compareByCompletedDesc = <TItem extends InboxItemLike>(a: TItem, b: TItem) =>
	(b.completedAt ?? 0) - (a.completedAt ?? 0);

export const getDaysOverdue = (
	item: Pick<InboxItemLike, "dueAt" | "allDay">,
	now = Date.now(),
) => {
	const boundary = dueBoundary(item);
	if (boundary === undefined) return 0;
	return Math.max(1, Math.ceil((now - boundary) / DAY_MS));
};

export const getDueSoonRelativeLabel = (
	item: Pick<InboxItemLike, "dueAt">,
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
	item: Pick<InboxItemLike, "completedAt">,
	now = Date.now(),
): string | null => {
	if (item.completedAt === undefined) return null;
	return formatCompletedLabel(item.completedAt, now);
};
