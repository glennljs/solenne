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
		const indexedItems = await ctx.db
			.query("items")
			.withIndex("by_householdId_and_primaryDateAt", (q) =>
				q
					.eq("householdId", args.householdId)
					.gte("primaryDateAt", args.rangeStart)
					.lte("primaryDateAt", args.rangeEnd),
			)
			.take(500);

		// Temporary dual-read fallback for pre-backfill documents.
		const fallbackItems = await ctx.db
			.query("items")
			.withIndex("by_householdId", (q) => q.eq("householdId", args.householdId))
			.take(500);

		const itemsById = new Map(indexedItems.map((item) => [item._id, item]));
		for (const item of fallbackItems) {
			const primaryDateAt = getPrimaryDateAt(item);
			if (
				item.primaryDateAt === undefined &&
				primaryDateAt !== undefined &&
				primaryDateAt >= args.rangeStart &&
				primaryDateAt <= args.rangeEnd
			) {
				itemsById.set(item._id, item);
			}
		}

		return [...itemsById.values()]
			.sort(compareByPrimaryDate)
			.map(serializeItem);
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
