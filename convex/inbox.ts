import { DAY_MS, UPCOMING_WINDOW_DAYS } from "@solenne/constants";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { query } from "./_generated/server";
import { normalizeActionability } from "./lib/actionability";
import { requireHouseholdMemberForQuery } from "./lib/helpers";

type BadgeCounts = {
	count: number;
	candidateCount: number;
	overdueCount: number;
	needsActionCount: number;
};

const getSafeTimezone = (timezone: string | undefined) => {
	const fallback = "UTC";
	const candidate = timezone || fallback;
	try {
		new Intl.DateTimeFormat("en-US", { timeZone: candidate });
		return candidate;
	} catch {
		return fallback;
	}
};

const getLocalDateParts = (timestamp: number, timezone: string) => {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(new Date(timestamp));
	const values = Object.fromEntries(
		parts.map((part) => [part.type, part.value]),
	);
	return {
		year: Number(values.year),
		month: Number(values.month),
		day: Number(values.day),
	};
};

const getTimezoneOffset = (timestamp: number, timezone: string) => {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23",
	}).formatToParts(new Date(timestamp));
	const values = Object.fromEntries(
		parts.map((part) => [part.type, part.value]),
	);
	const localAsUtc = Date.UTC(
		Number(values.year),
		Number(values.month) - 1,
		Number(values.day),
		Number(values.hour),
		Number(values.minute),
		Number(values.second),
	);
	return localAsUtc - timestamp;
};

const getLocalTimeAsUtc = (
	parts: { year: number; month: number; day: number },
	timezone: string,
) => {
	const utcGuess = Date.UTC(parts.year, parts.month - 1, parts.day);
	const offset = getTimezoneOffset(utcGuess, timezone);
	return utcGuess - offset;
};

const getStartOfLocalDay = (timestamp: number, timezone: string) =>
	getLocalTimeAsUtc(getLocalDateParts(timestamp, timezone), timezone);

const getEndOfLocalDay = (timestamp: number, timezone: string) => {
	const parts = getLocalDateParts(timestamp, timezone);
	return (
		getLocalTimeAsUtc(
			{ year: parts.year, month: parts.month, day: parts.day + 1 },
			timezone,
		) - 1
	);
};

const dueBoundary = (item: Doc<"items">, timezone: string) => {
	if (item.dueAt === undefined) return undefined;
	return item.allDay ? getEndOfLocalDay(item.dueAt, timezone) : item.dueAt;
};

const shouldCountActionItem = (
	item: Doc<"items">,
	now: number,
	timezone: string,
	needsActionDueEnd: number,
) => {
	if (normalizeActionability(item.actionability) !== "action") return null;
	const due = dueBoundary(item, timezone);
	if (due !== undefined) {
		if (due < now) return "overdue" as const;
		if (due <= needsActionDueEnd) return "needsAction" as const;
		return null;
	}
	if (item.startAt !== undefined) return null;
	return "needsAction" as const;
};

const countPendingCandidates = async (
	ctx: QueryCtx,
	householdId: Id<"households">,
) => {
	const candidates = await ctx.db
		.query("extractionCandidates")
		.withIndex("by_householdId_and_status", (q) =>
			q.eq("householdId", householdId).eq("status", "pendingReview"),
		)
		.collect();
	return candidates.length;
};

const listOpenItems = async (ctx: QueryCtx, householdId: Id<"households">) => {
	const statuses = ["new", "active"] as const;
	const itemGroups = await Promise.all(
		statuses.map((status) =>
			ctx.db
				.query("items")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId).eq("status", status),
				)
				.collect(),
		),
	);
	return itemGroups.flat();
};

export const getActionableBadgeCount = query({
	args: {
		householdId: v.id("households"),
	},
	handler: async (ctx, args): Promise<BadgeCounts> => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return {
				count: 0,
				candidateCount: 0,
				overdueCount: 0,
				needsActionCount: 0,
			};
		const household = await ctx.db.get(args.householdId);
		const timezone = getSafeTimezone(household?.timezone);
		const now = Date.now();
		const todayStart = getStartOfLocalDay(now, timezone);
		const needsActionDueEnd =
			todayStart + (UPCOMING_WINDOW_DAYS + 1) * DAY_MS - 1;
		const candidateCount = await countPendingCandidates(ctx, args.householdId);
		const items = await listOpenItems(ctx, args.householdId);
		let overdueCount = 0;
		let needsActionCount = 0;

		for (const item of items) {
			const bucket = shouldCountActionItem(
				item,
				now,
				timezone,
				needsActionDueEnd,
			);
			if (bucket === "overdue") overdueCount += 1;
			if (bucket === "needsAction") needsActionCount += 1;
		}

		return {
			count: candidateCount + overdueCount + needsActionCount,
			candidateCount,
			overdueCount,
			needsActionCount,
		};
	},
});
