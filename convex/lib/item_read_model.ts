import { DAY_MS } from "@solenne/constants";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { normalizeActionability } from "./actionability";
import { getPrimaryDateAt } from "./itemDates";
import {
	getVisiblePrimaryDateAt,
	UNDATED_VISIBLE_PRIMARY_DATE_AT,
} from "./itemVisibility";

export { DAY_MS };
export const DEFAULT_DUE_SOON_DAYS = 2;
export const MAX_CALENDAR_ITEMS = 1_000;

export type ListItemSort =
	| "date_asc"
	| "date_desc"
	| "created_desc"
	| "created_asc"
	| "title_asc";
export type ListItemDateField = "primary" | "due" | "start";

export const serializeItem = (item: Doc<"items">) => ({
	...item,
	actionability: normalizeActionability(item.actionability),
	primaryDateAt: getPrimaryDateAt(item),
});

export const compareByCalendarAt = (
	a: Doc<"items"> & { calendarAt: number },
	b: Doc<"items"> & { calendarAt: number },
) => a.calendarAt - b.calendarAt || a.createdAt - b.createdAt;

export async function listVisibleItemsByDateRange(
	ctx: QueryCtx,
	householdId: Id<"households">,
	rangeStart: number,
	rangeEnd: number,
) {
	const boundedRangeEnd = Math.min(
		rangeEnd,
		UNDATED_VISIBLE_PRIMARY_DATE_AT - 1,
	);
	if (boundedRangeEnd < rangeStart) {
		return [];
	}

	return await ctx.db
		.query("items")
		.withIndex("by_householdId_and_visiblePrimaryDateAt", (q) =>
			q
				.eq("householdId", householdId)
				.gte("visiblePrimaryDateAt", rangeStart)
				.lte("visiblePrimaryDateAt", boundedRangeEnd),
		)
		.take(MAX_CALENDAR_ITEMS);
}

export async function listVisibleItems(
	ctx: QueryCtx,
	householdId: Id<"households">,
	limit: number,
	options?: { includeOpenItems?: boolean },
) {
	const visibleItems = await ctx.db
		.query("items")
		.withIndex("by_householdId_and_visiblePrimaryDateAt", (q) =>
			q.eq("householdId", householdId).gte("visiblePrimaryDateAt", 0),
		)
		.take(limit);
	if (options?.includeOpenItems !== true) return visibleItems;

	const openItemGroups = await Promise.all(
		(["new", "active"] as const).map((status) =>
			ctx.db
				.query("items")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId).eq("status", status),
				)
				.collect(),
		),
	);
	const byId = new Map<Id<"items">, Doc<"items">>();
	for (const item of visibleItems) {
		byId.set(item._id, item);
	}
	for (const item of openItemGroups.flat()) {
		byId.set(item._id, item);
	}

	return [...byId.values()].sort(compareByVisiblePrimaryDate);
}

function compareByVisiblePrimaryDate(a: Doc<"items">, b: Doc<"items">) {
	const aDate =
		getVisiblePrimaryDateAt({
			status: a.status,
			primaryDateAt: getPrimaryDateAt(a),
			startAt: a.startAt,
			dueAt: a.dueAt,
		}) ?? Number.POSITIVE_INFINITY;
	const bDate =
		getVisiblePrimaryDateAt({
			status: b.status,
			primaryDateAt: getPrimaryDateAt(b),
			startAt: b.startAt,
			dueAt: b.dueAt,
		}) ?? Number.POSITIVE_INFINITY;
	return aDate - bDate || a.createdAt - b.createdAt;
}

export function serializeCalendarItem(item: Doc<"items">) {
	const calendarAt = getPrimaryDateAt(item);
	if (calendarAt === undefined) {
		return null;
	}

	return {
		...serializeItem(item),
		calendarAt,
		calendarTimeKind:
			item.startAt === calendarAt ? ("start" as const) : ("due" as const),
	};
}

export function isCalendarItem(
	item: ReturnType<typeof serializeCalendarItem>,
): item is NonNullable<ReturnType<typeof serializeCalendarItem>> {
	return item !== null;
}

export function getDateKey(timestamp: number, timezone: string) {
	try {
		return new Intl.DateTimeFormat("en-CA", {
			timeZone: timezone,
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
		}).format(new Date(timestamp));
	} catch {
		return new Intl.DateTimeFormat("en-CA", {
			timeZone: "UTC",
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
		}).format(new Date(timestamp));
	}
}

export function getWindowKeys(
	window: "today" | "this_week" | undefined,
	now: number,
	timezone: string,
) {
	if (!window) return null;
	if (window === "today") return new Set([getDateKey(now, timezone)]);
	const keys = new Set<string>();
	for (let offset = 0; offset < 7; offset += 1) {
		keys.add(getDateKey(now + offset * DAY_MS, timezone));
	}
	return keys;
}

export function getItemWindowTimestamp(item: Doc<"items">) {
	return item.startAt ?? item.dueAt ?? getPrimaryDateAt(item);
}

export function isOpenActionItem(item: Doc<"items">) {
	return (
		(item.status === "new" || item.status === "active") &&
		normalizeActionability(item.actionability) === "action"
	);
}

// Single source of truth for "unassigned" — an open, actionable item with no
// owner. Suggestion chips and assistant reads both use this predicate.
export function isUnassignedActionItem(item: Doc<"items">) {
	return isOpenActionItem(item) && !item.ownerUserId;
}

export function isOverdueItem(item: Doc<"items">, now: number) {
	return typeof item.dueAt === "number" && item.dueAt < now;
}

export function isDueSoonItem(
	item: Doc<"items">,
	now: number,
	dueSoonDays = DEFAULT_DUE_SOON_DAYS,
) {
	return (
		typeof item.dueAt === "number" &&
		item.dueAt >= now &&
		item.dueAt <= now + dueSoonDays * DAY_MS
	);
}

function formatAssistantTimestamp(
	timestamp: number,
	timezone: string,
	allDay = false,
) {
	try {
		return new Intl.DateTimeFormat("en-US", {
			timeZone: timezone,
			weekday: "long",
			month: "long",
			day: "numeric",
			year: "numeric",
			...(allDay ? {} : { hour: "numeric", minute: "2-digit" }),
		}).format(new Date(timestamp));
	} catch {
		return new Intl.DateTimeFormat("en-US", {
			timeZone: "UTC",
			weekday: "long",
			month: "long",
			day: "numeric",
			year: "numeric",
			...(allDay ? {} : { hour: "numeric", minute: "2-digit" }),
		}).format(new Date(timestamp));
	}
}

export function getAssistantTimingText(
	item: {
		dueAt?: number | null;
		startAt?: number | null;
		endAt?: number | null;
		primaryDateAt?: number | null;
		allDay?: boolean | null;
	},
	timezone: string,
) {
	if (typeof item.startAt === "number") {
		const startText = formatAssistantTimestamp(
			item.startAt,
			timezone,
			item.allDay === true,
		);
		if (typeof item.endAt === "number") {
			return `Starts ${startText}; ends ${formatAssistantTimestamp(
				item.endAt,
				timezone,
				item.allDay === true,
			)}`;
		}
		return `Starts ${startText}`;
	}
	if (typeof item.dueAt === "number") {
		return `Due ${formatAssistantTimestamp(
			item.dueAt,
			timezone,
			item.allDay === true,
		)}`;
	}
	const primaryDateAt =
		typeof item.primaryDateAt === "number"
			? item.primaryDateAt
			: typeof item.startAt === "number"
				? item.startAt
				: typeof item.dueAt === "number"
					? item.dueAt
					: undefined;
	if (typeof primaryDateAt === "number") {
		return `Scheduled ${formatAssistantTimestamp(primaryDateAt, timezone)}`;
	}
	return null;
}

export function serializeAssistantToolItem(
	item: Doc<"items">,
	now: number,
	timezone = "UTC",
	ownerContext?: {
		currentUserId: Id<"users">;
		ownerNames: ReadonlyMap<string, string>;
		kidNames?: ReadonlyMap<string, string>;
	},
) {
	const serialized = serializeItem(item);
	return {
		_id: item._id,
		createdAt: item.createdAt,
		updatedAt: item.updatedAt,
		title: item.title,
		summary: item.summary,
		location: item.location,
		type: item.type,
		actionability: serialized.actionability,
		status: item.status,
		ownerUserId: item.ownerUserId,
		ownerName: item.ownerUserId
			? (ownerContext?.ownerNames.get(item.ownerUserId) ?? null)
			: null,
		ownerIsCurrentUser:
			item.ownerUserId !== undefined &&
			item.ownerUserId === ownerContext?.currentUserId,
		kidName: item.kidId
			? (ownerContext?.kidNames?.get(item.kidId) ?? null)
			: null,
		primaryDateAt: serialized.primaryDateAt,
		dueAt: item.dueAt,
		startAt: item.startAt,
		endAt: item.endAt,
		allDay: item.allDay,
		timingText: getAssistantTimingText(item, timezone),
		isOverdue: isOverdueItem(item, now),
		isDueSoon: isDueSoonItem(item, now),
	};
}

export function getListItemDate(
	item: Doc<"items">,
	dateField: ListItemDateField | undefined,
) {
	if (dateField === "due") return item.dueAt;
	if (dateField === "start") return item.startAt;
	return getItemWindowTimestamp(item);
}

export function itemMatchesText(item: Doc<"items">, query: string | undefined) {
	const text = query?.trim().replace(/\s+/g, " ");
	if (!text) return true;
	const needle = text.toLowerCase();
	const haystack = [item.title, item.summary, item.location, item.evidenceText]
		.filter((value): value is string => typeof value === "string")
		.join(" ")
		.toLowerCase();
	return haystack.includes(needle);
}

export function compareToolItems(
	sort: ListItemSort,
	dateField: ListItemDateField | undefined,
) {
	return (a: Doc<"items">, b: Doc<"items">) => {
		if (sort === "title_asc") return a.title.localeCompare(b.title);
		if (sort === "created_asc") return a.createdAt - b.createdAt;
		if (sort === "created_desc") return b.createdAt - a.createdAt;
		const aDate = getListItemDate(a, dateField) ?? Number.MAX_SAFE_INTEGER;
		const bDate = getListItemDate(b, dateField) ?? Number.MAX_SAFE_INTEGER;
		return sort === "date_desc" ? bDate - aDate : aDate - bDate;
	};
}

export function serializeToolItemEvent(event: Doc<"itemEvents">) {
	return {
		_id: event._id,
		itemId: event.itemId,
		actorUserId: event.actorUserId,
		eventType: event.eventType,
		summary: event.summary,
		data: event.data,
		createdAt: event.createdAt,
	};
}

export function visiblePrimaryDateForItem(args: {
	status: Doc<"items">["status"];
	primaryDateAt?: number;
	startAt?: number;
	dueAt?: number;
}) {
	return getVisiblePrimaryDateAt(args);
}
