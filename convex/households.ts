import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireHouseholdMember, requireUser } from "./lib/helpers";

export const createHousehold = mutation({
	args: { name: v.string() },
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const householdId = await ctx.db.insert("households", {
			name: args.name,
			createdBy: userId,
			createdAt: Date.now(),
		});
		await ctx.db.insert("household_members", {
			householdId,
			userId,
			role: "owner",
			joinedAt: Date.now(),
		});
		return householdId;
	},
});

export const getCurrentHousehold = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return null;
		const memberships = await ctx.db
			.query("household_members")
			.withIndex("by_user", (q) => q.eq("userId", userId))
			.take(1);
		if (memberships.length === 0) return null;
		return await ctx.db.get(memberships[0].householdId);
	},
});

export const getHousehold = query({
	args: { householdId: v.id("households") },
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		return await ctx.db.get(args.householdId);
	},
});
