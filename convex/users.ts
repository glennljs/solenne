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
	args: { name: v.string() },
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		await ctx.db.patch(userId, { name: args.name.trim() });
	},
});
