import { v } from "convex/values";
import { query } from "./_generated/server";
import type { BadgeCounts } from "./lib/actionableCounts";
import { computeActionableBadgeCounts } from "./lib/actionableCounts";
import { requireHouseholdMemberForQuery } from "./lib/helpers";
import { getSafeTimezone } from "./lib/localDay";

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
		return computeActionableBadgeCounts(
			ctx,
			args.householdId,
			timezone,
			Date.now(),
		);
	},
});
