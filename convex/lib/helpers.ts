import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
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

/**
 * Authorization guard for *reactive queries*, where `requireHouseholdMember`
 * is too aggressive. Convex re-runs every live subscription on the server the
 * instant the auth token changes during sign-out — before React unmounts the
 * subscribing components — so a throwing guard fires one last time mid-logout
 * and shows up as "Uncaught ConvexError" console noise.
 *
 * Difference from `requireHouseholdMember`:
 *  - Returns `null` (no throw) when the caller is unauthenticated. That is the
 *    expected state during the logout/token-clear transition (or an expired
 *    session); it is never a real bug — the `_auth` route gate handles the
 *    redirect. Callers should `return` a benign empty value (`null`, `[]`, …)
 *    when this returns `null`.
 *  - Still THROWS when an *authenticated* user requests a household they don't
 *    belong to. That's a genuine anomaly (a bad client arg or an access
 *    attempt) and must stay loud and detectable.
 *
 * Mutations and actions must keep using `requireHouseholdMember` (always throws).
 */
export async function requireHouseholdMemberForQuery(
	ctx: QueryCtx,
	householdId: Id<"households">,
): Promise<Doc<"householdMembers"> | null> {
	const userId = await getAuthUserId(ctx);
	if (userId === null) return null;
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
