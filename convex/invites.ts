import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import { requireHouseholdOwner, requireUser } from "./lib/helpers";

export const createInviteToken = mutation({
	args: {
		householdId: v.id("households"),
		role: v.union(v.literal("owner"), v.literal("member")),
		expiresInHours: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		const membership = await requireHouseholdOwner(ctx, args.householdId);
		const token = crypto.randomUUID();
		const now = Date.now();
		const expiresAt = now + (args.expiresInHours ?? 48) * 3_600_000;
		await ctx.db.insert("invites", {
			householdId: args.householdId,
			token,
			role: args.role,
			status: "pending",
			createdBy: membership.userId,
			createdAt: now,
			expiresAt,
		});
		return token;
	},
});

export const getInviteInfo = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		const tokenDoc = await ctx.db
			.query("invites")
			.withIndex("by_token", (q) => q.eq("token", args.token))
			.unique();
		if (
			!tokenDoc ||
			tokenDoc.expiresAt < Date.now() ||
			tokenDoc.status !== "pending"
		) {
			return null;
		}
		return { householdId: tokenDoc.householdId, role: tokenDoc.role };
	},
});

export const sendInvite = mutation({
	args: {
		householdId: v.id("households"),
		email: v.string(),
		role: v.union(v.literal("owner"), v.literal("member")),
	},
	handler: async (ctx, args) => {
		const membership = await requireHouseholdOwner(ctx, args.householdId);

		// Prevent duplicate pending invite for the same email
		const pending = await ctx.db
			.query("invites")
			.withIndex("by_householdId_and_status", (q) =>
				q.eq("householdId", args.householdId).eq("status", "pending"),
			)
			.take(50);
		if (pending.some((i) => i.email === args.email)) {
			throw new ConvexError("An active invite already exists for this email");
		}

		const token = crypto.randomUUID();
		const now = Date.now();
		await ctx.db.insert("invites", {
			householdId: args.householdId,
			email: args.email,
			token,
			role: args.role,
			status: "pending",
			createdBy: membership.userId,
			createdAt: now,
			expiresAt: now + 48 * 3_600_000,
		});

		const household = await ctx.db.get(args.householdId);
		const inviter = await ctx.db.get(membership.userId);

		await ctx.runMutation(internal.email.sendInviteEmail, {
			to: args.email,
			householdName: household!.name,
			inviterName: inviter?.name,
			token,
		});

		return token;
	},
});

export const acceptInvite = mutation({
	args: { token: v.string(), displayName: v.optional(v.string()) },
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		if (args.displayName) {
			await ctx.db.patch(userId, { name: args.displayName.trim() });
		}
		const tokenDoc = await ctx.db
			.query("invites")
			.withIndex("by_token", (q) => q.eq("token", args.token))
			.unique();
		if (
			!tokenDoc ||
			tokenDoc.expiresAt < Date.now() ||
			tokenDoc.status !== "pending"
		) {
			throw new ConvexError("Invalid or expired invite");
		}
		await ctx.runMutation(internal.household_members.addMember, {
			householdId: tokenDoc.householdId,
			userId,
			role: tokenDoc.role,
		});
		await ctx.db.patch(tokenDoc._id, {
			status: "accepted",
			acceptedAt: Date.now(),
			acceptedByUserId: userId,
		});
		return tokenDoc.householdId;
	},
});
