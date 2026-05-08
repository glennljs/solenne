import type { Id } from "@convex/_generated/dataModel";
import type { TypeBadgeItemType } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";

export const DAY = 24 * 60 * 60 * 1000;
export const UPCOMING_WINDOW_DAYS = 7;
const DONE_WINDOW_DAYS = 14;

export type InboxItemStatus = "new" | "active" | "waiting" | "done" | "dismissed";

export type InboxItem = {
	_id: Id<"items">;
	actionability: "action" | "fyi";
	type: TypeBadgeItemType;
	title: string;
	summary?: string;
	location?: string;
	primaryDateAt?: number;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	status: InboxItemStatus;
	ownerUserId?: Id<"users">;
	completedAt?: number;
};

export type GroupedItems = {
	overdue: InboxItem[];
	needsAction: InboxItem[];
	upcoming: InboxItem[];
	waiting: InboxItem[];
	done: InboxItem[];
};

const startOfDay = (timestamp: number) => {
	const date = new Date(timestamp);
	return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
};

const endOfDay = (timestamp: number) => {
	const date = new Date(timestamp);
	return new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate(),
		23,
		59,
		59,
		999
	).getTime();
};

const isOpen = (item: InboxItem) => item.status === "new" || item.status === "active";

const dueBoundary = (item: InboxItem) => {
	if (item.dueAt === undefined) return undefined;
	return item.allDay ? endOfDay(item.dueAt) : item.dueAt;
};

const startBoundary = (item: InboxItem) => {
	if (item.startAt === undefined) return undefined;
	return item.allDay ? endOfDay(item.startAt) : item.startAt;
};

export const groupItems = (items: InboxItem[], now = Date.now()): GroupedItems => {
	const todayStart = startOfDay(now);
	const needsActionDueEnd = todayStart + (UPCOMING_WINDOW_DAYS + 1) * DAY - 1;
	const upcomingEnd = now + UPCOMING_WINDOW_DAYS * DAY;
	const doneCutoff = now - DONE_WINDOW_DAYS * DAY;
	const groups: GroupedItems = {
		overdue: [],
		needsAction: [],
		upcoming: [],
		waiting: [],
		done: []
	};

	for (const item of items) {
		if (item.status === "dismissed") continue;

		if (item.actionability === "fyi" && isOpen(item)) {
			const start = startBoundary(item);
			if (start !== undefined && start >= now && start <= upcomingEnd) {
				groups.upcoming.push(item);
			}
			continue;
		}

		if (item.status === "waiting") {
			groups.waiting.push(item);
			continue;
		}

		if (item.status === "done") {
			const completedAt = item.completedAt ?? item.primaryDateAt;
			if (completedAt === undefined || completedAt >= doneCutoff) {
				groups.done.push(item);
			}
			continue;
		}

		const due = dueBoundary(item);
		if (due !== undefined) {
			if (due < now) groups.overdue.push(item);
			else if (due <= needsActionDueEnd) groups.needsAction.push(item);
			continue;
		}

		const start = startBoundary(item);
		if (start !== undefined) {
			if (start >= now && start <= upcomingEnd) {
				groups.upcoming.push(item);
			}
			continue;
		}

		groups.needsAction.push(item);
	}

	groups.overdue.sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity));
	groups.needsAction.sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity));
	groups.upcoming.sort((a, b) => (a.startAt ?? Infinity) - (b.startAt ?? Infinity));
	groups.waiting.sort(
		(a, b) =>
			(a.dueAt ?? a.startAt ?? Infinity) - (b.dueAt ?? b.startAt ?? Infinity)
	);
	groups.done.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

	return groups;
};

export const formatRelativeDay = (timestamp: number, prefix?: string): string => {
	const diff = Math.round((startOfDay(timestamp) - startOfDay(Date.now())) / DAY);
	const withPrefix = (label: string) => (prefix ? `${prefix} ${label}` : label);
	if (diff === 0) return "Today";
	if (diff === 1) return "Tomorrow";
	if (diff === -1) return "Yesterday";
	if (diff > 1 && diff <= 6) {
		return withPrefix(new Date(timestamp).toLocaleDateString("en-US", { weekday: "long" }));
	}
	return withPrefix(
		new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" })
	);
};

export const formatTime = (timestamp: number) =>
	new Date(timestamp).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit"
	});

export const daysOverdue = (timestamp: number) =>
	Math.max(1, Math.ceil((Date.now() - timestamp) / DAY));

export const formatCompletedLabel = (timestamp?: number) => {
	if (timestamp === undefined) return "Completed";
	const diff = Math.round((startOfDay(Date.now()) - startOfDay(timestamp)) / DAY);
	if (diff === 0) return "Completed today";
	if (diff === 1) return "Completed yesterday";
	return `Completed ${new Date(timestamp).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric"
	})}`;
};

export const typeDotColors: Record<TypeBadgeItemType, string> = {
	task: solenneColors.typeTask,
	event: solenneColors.typeEvent,
	deadline: solenneColors.typeDeadline,
	payment: solenneColors.typePayment,
	form: solenneColors.typeForm,
	pickup: solenneColors.typePickup,
	bring: solenneColors.typeBring,
	fyi: solenneColors.typeFyi,
	other: solenneColors.stone
};

export const getTypeDotColor = (type: TypeBadgeItemType) => typeDotColors[type];

export const isTypeBadgeItemType = (value: string): value is TypeBadgeItemType =>
	value in typeDotColors;
