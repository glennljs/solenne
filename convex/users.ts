import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./lib/helpers";

export const getCurrentUser = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return null;
		return await ctx.db.get(userId);
	},
});

export const updateProfile = mutation({
	args: {
		name: v.optional(v.string()),
		timezone: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const patch: Record<string, string> = {};
		if (args.name !== undefined) patch.name = args.name.trim();
		if (args.timezone !== undefined) patch.timezone = args.timezone;
		if (Object.keys(patch).length > 0) {
			await ctx.db.patch(userId, patch);
		}
	},
});

export const deleteAccount = mutation({
	args: {},
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);

		// Find all households this user is a member of
		const memberships = await ctx.db
			.query("householdMembers")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.take(100);

		for (const membership of memberships) {
			const { householdId } = membership;

			// Check if user is the sole owner of this household
			const allMembers = await ctx.db
				.query("householdMembers")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(100);
			const activeOwners = allMembers.filter(
				(m) => m.role === "owner" && m.status === "active",
			);

			if (activeOwners.length === 1 && activeOwners[0].userId === userId) {
				// Sole owner — delete the entire household
				for (const m of allMembers) {
					await ctx.db.delete(m._id);
				}
				const items = await ctx.db
					.query("items")
					.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
					.take(200);
				for (const item of items) {
					await ctx.db.delete(item._id);
				}
				const invites = await ctx.db
					.query("invites")
					.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
					.take(100);
				for (const invite of invites) {
					await ctx.db.delete(invite._id);
				}
				await ctx.db.delete(householdId);
			} else {
				// Remove only this user's membership
				await ctx.db.delete(membership._id);
			}
		}

		// Delete the user doc last
		await ctx.db.delete(userId);
	},
});
