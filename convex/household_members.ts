import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { requireHouseholdMember, requireHouseholdOwner } from "./lib/helpers";

export const getMembers = query({
	args: { householdId: v.id("households") },
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		return await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId", (q) => q.eq("householdId", args.householdId))
			.take(100);
	},
});

export const getMembersWithUsers = query({
	args: { householdId: v.id("households") },
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const members = await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId", (q) => q.eq("householdId", args.householdId))
			.take(100);
		return await Promise.all(
			members.map(async (member) => ({
				member,
				user: await ctx.db.get(member.userId),
			})),
		);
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
			.query("householdMembers")
			.withIndex("by_householdId_and_userId", (q) =>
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
			.query("householdMembers")
			.withIndex("by_householdId_and_userId", (q) =>
				q.eq("householdId", args.householdId).eq("userId", args.userId),
			)
			.unique();
		if (existing) return;
		const now = Date.now();
		await ctx.db.insert("householdMembers", {
			householdId: args.householdId,
			userId: args.userId,
			role: args.role,
			status: "active",
			createdAt: now,
			joinedAt: now,
		});
	},
});
