import { v } from "convex/values";
import { query } from "./_generated/server";
import { normalizeActionability } from "./lib/actionability";
import { requireHouseholdMember } from "./lib/helpers";

export const listByHouseholdAndDateRange = query({
	args: {
		householdId: v.id("households"),
		rangeStart: v.number(),
		rangeEnd: v.number(),
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const items = await ctx.db
			.query("items")
			.withIndex("by_householdId_and_dueAt", (q) =>
				q
					.eq("householdId", args.householdId)
					.gte("dueAt", args.rangeStart)
					.lte("dueAt", args.rangeEnd),
			)
			.take(500);
		return items.map((item) => ({
			...item,
			actionability: normalizeActionability(item.actionability),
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
			.map((item) => ({
				...item,
				actionability: normalizeActionability(item.actionability),
			}))
			.sort(
				(a, b) =>
					(a.dueAt ?? Number.POSITIVE_INFINITY) -
					(b.dueAt ?? Number.POSITIVE_INFINITY),
			)
			.slice(0, args.limit ?? 100);
	},
});
