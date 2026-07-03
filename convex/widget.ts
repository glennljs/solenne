import { DAY_MS } from "@solenne/constants";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { normalizeActionability } from "./lib/actionability";
import type { BadgeCounts } from "./lib/actionableCounts";
import {
	computeActionableBadgeCounts,
	dueBoundary,
} from "./lib/actionableCounts";
import { requireHouseholdMemberForQuery } from "./lib/helpers";
import {
	getEndOfLocalDay,
	getLocalDateParts,
	getSafeTimezone,
	getStartOfLocalDay,
} from "./lib/localDay";

export const WIDGET_SNAPSHOT_SCHEMA_VERSION = 1;

const MAX_ROWS_PER_LIST = 8;
const EVENT_SCAN_LIMIT = 50;
const DUE_SCAN_LIMIT = 100;
// Overdue items older than this are stale noise on a glance surface; the
// inbox badge still counts them globally via computeActionableBadgeCounts.
const OVERDUE_LOOKBACK_MS = 30 * DAY_MS;
const openStatuses = ["new", "active"] as const;

export type WidgetEventRow = {
	id: string;
	title: string;
	startAt: number;
	endAt: number | null;
	allDay: boolean;
	type: Doc<"items">["type"];
	location: string | null;
	mine: boolean;
};

export type WidgetDueRow = {
	id: string;
	title: string;
	dueAt: number;
	allDay: boolean;
	type: Doc<"items">["type"];
	overdue: boolean;
	mine: boolean;
};

export type WidgetDay = {
	dateKey: string;
	events: WidgetEventRow[];
	due: WidgetDueRow[];
};

export type WidgetSnapshot = {
	schemaVersion: number;
	generatedAt: number;
	householdName: string;
	timezone: string;
	inbox: BadgeCounts;
	days: WidgetDay[];
};

const toDateKey = (timestamp: number, timezone: string) => {
	const parts = getLocalDateParts(timestamp, timezone);
	const pad = (value: number) => String(value).padStart(2, "0");
	return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
};

export const getTodaySnapshot = query({
	args: {
		householdId: v.id("households"),
	},
	handler: async (ctx, args): Promise<WidgetSnapshot | null> => {
		const membership = await requireHouseholdMemberForQuery(
			ctx,
			args.householdId,
		);
		if (!membership) return null;
		const household = await ctx.db.get(args.householdId);
		if (!household) return null;

		const timezone = getSafeTimezone(household.timezone);
		const now = Date.now();
		const todayStart = getStartOfLocalDay(now, timezone);
		const todayEnd = getEndOfLocalDay(now, timezone);
		const tomorrowEnd = getEndOfLocalDay(todayEnd + 1, timezone);

		const eventGroups = await Promise.all(
			openStatuses.map((status) =>
				ctx.db
					.query("items")
					.withIndex("by_householdId_and_status_and_startAt", (q) =>
						q
							.eq("householdId", args.householdId)
							.eq("status", status)
							.gte("startAt", todayStart)
							.lte("startAt", tomorrowEnd),
					)
					.take(EVENT_SCAN_LIMIT),
			),
		);
		const dueGroups = await Promise.all(
			openStatuses.map((status) =>
				ctx.db
					.query("items")
					.withIndex("by_householdId_and_status_and_dueAt", (q) =>
						q
							.eq("householdId", args.householdId)
							.eq("status", status)
							.gte("dueAt", todayStart - OVERDUE_LOOKBACK_MS)
							.lte("dueAt", tomorrowEnd),
					)
					.take(DUE_SCAN_LIMIT),
			),
		);

		const isMine = (item: Doc<"items">) =>
			item.ownerUserId !== undefined && item.ownerUserId === membership.userId;

		const toEventRow = (item: Doc<"items">): WidgetEventRow => ({
			id: item._id,
			title: item.title,
			startAt: item.startAt as number,
			endAt: item.endAt ?? null,
			allDay: item.allDay === true,
			type: item.type,
			location: item.location ?? null,
			mine: isMine(item),
		});

		const events = eventGroups
			.flat()
			.sort((a, b) => (a.startAt as number) - (b.startAt as number));
		const todayEvents = events.filter(
			(item) => (item.startAt as number) <= todayEnd,
		);
		const tomorrowEvents = events.filter(
			(item) => (item.startAt as number) > todayEnd,
		);

		const dueEntries = dueGroups
			.flat()
			.filter((item) => normalizeActionability(item.actionability) === "action")
			// Items already surfaced as events today/tomorrow are not repeated
			// as due rows.
			.filter(
				(item) =>
					!(
						item.startAt !== undefined &&
						item.startAt >= todayStart &&
						item.startAt <= tomorrowEnd
					),
			)
			.map((item) => ({
				item,
				boundary: dueBoundary(item, timezone) as number,
			}))
			.sort((a, b) => a.boundary - b.boundary);

		const toDueRow = ({
			item,
			boundary,
		}: {
			item: Doc<"items">;
			boundary: number;
		}): WidgetDueRow => ({
			id: item._id,
			title: item.title,
			dueAt: item.dueAt as number,
			allDay: item.allDay === true,
			type: item.type,
			overdue: boundary < now,
			mine: isMine(item),
		});

		const todayDue = dueEntries.filter((entry) => entry.boundary <= todayEnd);
		const tomorrowDue = dueEntries.filter((entry) => entry.boundary > todayEnd);

		return {
			schemaVersion: WIDGET_SNAPSHOT_SCHEMA_VERSION,
			generatedAt: now,
			householdName: household.name,
			timezone,
			inbox: await computeActionableBadgeCounts(
				ctx,
				args.householdId,
				timezone,
				now,
			),
			days: [
				{
					dateKey: toDateKey(now, timezone),
					events: todayEvents.slice(0, MAX_ROWS_PER_LIST).map(toEventRow),
					due: todayDue.slice(0, MAX_ROWS_PER_LIST).map(toDueRow),
				},
				{
					dateKey: toDateKey(todayEnd + 1, timezone),
					events: tomorrowEvents.slice(0, MAX_ROWS_PER_LIST).map(toEventRow),
					due: tomorrowDue.slice(0, MAX_ROWS_PER_LIST).map(toDueRow),
				},
			],
		};
	},
});
