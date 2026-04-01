import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { ensureForwardingSourceForHousehold } from "./forwarding";
import {
	requireHouseholdMember,
	requireHouseholdOwner,
	requireUser,
} from "./lib/helpers";

export const createHousehold = mutation({
	args: { name: v.string(), displayName: v.optional(v.string()) },
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		if (args.displayName) {
			await ctx.db.patch(userId, { name: args.displayName.trim() });
		}
		const now = Date.now();
		const householdId = await ctx.db.insert("households", {
			name: args.name,
			createdBy: userId,
			createdAt: now,
			updatedAt: now,
		});
		await ctx.db.insert("householdMembers", {
			householdId,
			userId,
			role: "owner",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});

		await ensureForwardingSourceForHousehold(ctx, {
			householdId,
			createdBy: userId,
			householdName: args.name.trim() || args.name,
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
			.query("householdMembers")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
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

export const updateName = mutation({
	args: { householdId: v.id("households"), name: v.string() },
	handler: async (ctx, args) => {
		await requireHouseholdOwner(ctx, args.householdId);
		await ctx.db.patch(args.householdId, {
			name: args.name.trim(),
			updatedAt: Date.now(),
		});
	},
});
