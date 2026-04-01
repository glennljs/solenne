import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export async function requireUser(
	ctx: QueryCtx | MutationCtx,
): Promise<{ userId: Id<"users"> }> {
	const userId = await getAuthUserId(ctx);
	if (userId === null) throw new ConvexError("Not authenticated");
	return { userId };
}

export async function requireHouseholdMember(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
) {
	const { userId } = await requireUser(ctx);
	const membership = await ctx.db
		.query("householdMembers")
		.withIndex("by_householdId_and_userId", (q) =>
			q.eq("householdId", householdId).eq("userId", userId),
		)
		.unique();
	if (!membership) throw new ConvexError("Not a member of this household");
	return membership;
}

export async function requireHouseholdOwner(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
) {
	const membership = await requireHouseholdMember(ctx, householdId);
	if (membership.role !== "owner")
		throw new ConvexError("Owner access required");
	return membership;
}
