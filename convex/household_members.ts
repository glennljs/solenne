import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { requireHouseholdMember, requireHouseholdOwner } from "./lib/helpers";

export const getMembers = query({
	args: { householdId: v.id("households") },
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		return await ctx.db
			.query("household_members")
			.withIndex("by_household", (q) => q.eq("householdId", args.householdId))
			.take(100);
	},
});

export const removeMember = mutation({
	args: {
		householdId: v.id("households"),
		targetUserId: v.id("users"),
	},
	handler: async (ctx, args) => {
		const callerMembership = await requireHouseholdOwner(ctx, args.householdId);
		if (args.targetUserId === callerMembership.userId) {
			throw new ConvexError("Cannot remove yourself as owner");
		}
		const membership = await ctx.db
			.query("household_members")
			.withIndex("by_household_and_user", (q) =>
				q
					.eq("householdId", args.householdId)
					.eq("userId", args.targetUserId),
			)
			.unique();
		if (!membership) throw new ConvexError("Member not found");
		await ctx.db.delete(membership._id);
	},
});

export const addMember = internalMutation({
	args: {
		householdId: v.id("households"),
		userId: v.id("users"),
		role: v.union(v.literal("owner"), v.literal("member")),
	},
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("household_members")
			.withIndex("by_household_and_user", (q) =>
				q.eq("householdId", args.householdId).eq("userId", args.userId),
			)
			.unique();
		if (existing) return;
		await ctx.db.insert("household_members", {
			householdId: args.householdId,
			userId: args.userId,
			role: args.role,
			joinedAt: Date.now(),
		});
	},
});
