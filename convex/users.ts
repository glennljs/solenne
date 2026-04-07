import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
	deleteAccountStateForUser,
	deleteHouseholdCascade,
} from "./lib/account_deletion";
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

		while (true) {
			const [membership] = await ctx.db
				.query("householdMembers")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.take(1);
			if (!membership) break;

			const allMembers = [];
			for await (const member of ctx.db
				.query("householdMembers")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", membership.householdId),
				)) {
				allMembers.push(member);
			}
			const activeOwners = allMembers.filter(
				(m) => m.role === "owner" && m.status === "active",
			);

			if (activeOwners.length === 1 && activeOwners[0].userId === userId) {
				await deleteHouseholdCascade(ctx, membership.householdId);
			} else {
				await ctx.db.delete(membership._id);
			}
		}

		await deleteAccountStateForUser(ctx, userId);
		await ctx.db.delete(userId);
	},
});
