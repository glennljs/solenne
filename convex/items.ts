import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { normalizeActionability } from "./lib/actionability";
import { requireHouseholdMember } from "./lib/helpers";
import { getPrimaryDateAt } from "./lib/itemDates";

const serializeItem = (item: Doc<"items">) => ({
	...item,
	actionability: normalizeActionability(item.actionability),
	primaryDateAt: getPrimaryDateAt(item),
});

const compareByCalendarAt = (
	a: Doc<"items"> & { calendarAt: number },
	b: Doc<"items"> & { calendarAt: number },
) => a.calendarAt - b.calendarAt || a.createdAt - b.createdAt;

const compareByPrimaryDate = (a: Doc<"items">, b: Doc<"items">) =>
	(getPrimaryDateAt(a) ?? Number.POSITIVE_INFINITY) -
		(getPrimaryDateAt(b) ?? Number.POSITIVE_INFINITY) ||
	a.createdAt - b.createdAt;

export const listByHouseholdAndDateRange = query({
	args: {
		householdId: v.id("households"),
		rangeStart: v.number(),
		rangeEnd: v.number(),
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const dueItems = await ctx.db
			.query("items")
			.withIndex("by_householdId_and_dueAt", (q) =>
				q
					.eq("householdId", args.householdId)
					.gte("dueAt", args.rangeStart)
					.lte("dueAt", args.rangeEnd),
			)
			.take(500);
		const startItems = await ctx.db
			.query("items")
			.withIndex("by_householdId_and_startAt", (q) =>
				q
					.eq("householdId", args.householdId)
					.gte("startAt", args.rangeStart)
					.lte("startAt", args.rangeEnd),
			)
			.take(500);

		const itemsById = new Map<
			Doc<"items">["_id"],
			Doc<"items"> & { calendarAt: number; calendarTimeKind: "start" | "due" }
		>();
		for (const item of dueItems) {
			if (item.dueAt === undefined) continue;
			itemsById.set(item._id, {
				...item,
				calendarAt: item.dueAt,
				calendarTimeKind: "due",
			});
		}
		for (const item of startItems) {
			if (item.startAt === undefined) continue;
			itemsById.set(item._id, {
				...item,
				calendarAt: item.startAt,
				calendarTimeKind: "start",
			});
		}

		return [...itemsById.values()]
			.sort(compareByCalendarAt)
			.map((item) => ({
				...serializeItem(item),
				calendarAt: item.calendarAt,
				calendarTimeKind: item.calendarTimeKind,
			}));
	},
});

export const listByHousehold = query({
	args: {
		householdId: v.id("households"),
		limit: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const items = await ctx.db
			.query("items")
			.withIndex("by_householdId", (q) => q.eq("householdId", args.householdId))
			.take(200);
		return items
			.sort(compareByPrimaryDate)
			.map(serializeItem)
			.slice(0, args.limit ?? 100);
	},
});
