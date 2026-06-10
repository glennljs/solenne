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

export async function requireAssignableOwner(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
	ownerUserId: Id<"users"> | undefined,
) {
	if (!ownerUserId) return;
	const membership = await ctx.db
		.query("householdMembers")
		.withIndex("by_householdId_and_userId", (q) =>
			q.eq("householdId", householdId).eq("userId", ownerUserId),
		)
		.unique();
	if (!membership || membership.status !== "active") {
		throw new ConvexError("Owner must be an active household member");
	}
}

export async function getSoleActiveHouseholdMemberUserId(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
): Promise<Id<"users"> | null> {
	const members = await ctx.db
		.query("householdMembers")
		.withIndex("by_householdId_and_status", (q) =>
			q.eq("householdId", householdId).eq("status", "active"),
		)
		.take(2);
	return members.length === 1 ? members[0]!.userId : null;
}
