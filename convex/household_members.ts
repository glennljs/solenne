import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import {
	requireHouseholdMemberForQuery,
	requireHouseholdOwner,
} from "./lib/helpers";
import { getHouseholdMemberProfileSnapshot } from "./lib/householdMemberProfiles";

export const getMembers = query({
	args: { householdId: v.id("households") },
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return [];
		return await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId", (q) => q.eq("householdId", args.householdId))
			.take(100);
	},
});

export const getMembersWithUsers = query({
	args: { householdId: v.id("households") },
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return [];
		const members = await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId", (q) => q.eq("householdId", args.householdId))
			.take(100);
		return members.map((member) => ({
			member,
			user: {
				_id: member.userId,
				email: member.userEmail,
				name: member.userName,
			},
		}));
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
				q.eq("householdId", args.householdId).eq("userId", args.targetUserId),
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
		userEmail: v.optional(v.string()),
		userName: v.optional(v.string()),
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
		const user =
			args.userName !== undefined || args.userEmail !== undefined
				? {
						name: args.userName,
						email: args.userEmail,
					}
				: await ctx.db.get(args.userId);
		const snapshot = getHouseholdMemberProfileSnapshot(user);
		const now = Date.now();
		await ctx.db.insert("householdMembers", {
			householdId: args.householdId,
			userId: args.userId,
			...snapshot,
			role: args.role,
			status: "active",
			createdAt: now,
			joinedAt: now,
		});
	},
});
