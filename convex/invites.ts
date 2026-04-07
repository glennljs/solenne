import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	type MutationCtx,
	mutation,
	type QueryCtx,
	query,
} from "./_generated/server";
import { requireHouseholdOwner, requireUser } from "./lib/helpers";

const INVITE_EXPIRATION_MS = 48 * 3_600_000;
const MAX_PENDING_INVITES = 50;

function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

async function getInviteContext(
	ctx: QueryCtx | MutationCtx,
	invite: Doc<"invites">,
) {
	const [household, inviter] = await Promise.all([
		ctx.db.get(invite.householdId),
		ctx.db.get(invite.createdBy),
	]);

	return {
		householdId: invite.householdId,
		householdName: household?.name ?? "Household",
		inviterName: inviter?.name,
		email: invite.email,
		role: invite.role,
		createdAt: invite.createdAt,
		expiresAt: invite.expiresAt,
	};
}

async function getActivePendingInvites(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	const now = Date.now();
	const pendingInvites = await ctx.db
		.query("invites")
		.withIndex("by_householdId_and_status", (q) =>
			q.eq("householdId", householdId).eq("status", "pending"),
		)
		.order("desc")
		.take(MAX_PENDING_INVITES);

	const activeInvites: Doc<"invites">[] = [];
	for (const invite of pendingInvites) {
		if (invite.expiresAt < now) {
			await ctx.db.patch(invite._id, { status: "expired" });
			continue;
		}
		activeInvites.push(invite);
	}

	return activeInvites;
}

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
		if (!tokenDoc) {
			return {
				status: "missing" as const,
			};
		}

		const context = await getInviteContext(ctx, tokenDoc);
		if (tokenDoc.status === "pending" && tokenDoc.expiresAt >= Date.now()) {
			return {
				status: "pending" as const,
				...context,
			};
		}

		return {
			status:
				tokenDoc.status === "pending" && tokenDoc.expiresAt < Date.now()
					? ("expired" as const)
					: tokenDoc.status,
			...context,
		};
	},
});

export const listPendingInvites = query({
	args: {
		householdId: v.id("households"),
	},
	handler: async (ctx, args) => {
		await requireHouseholdOwner(ctx, args.householdId);

		const pendingInvites = await ctx.db
			.query("invites")
			.withIndex("by_householdId_and_status", (q) =>
				q.eq("householdId", args.householdId).eq("status", "pending"),
			)
			.order("desc")
			.take(MAX_PENDING_INVITES);

		const activeInvites = pendingInvites.filter(
			(invite) => invite.expiresAt >= Date.now(),
		);

		return await Promise.all(
			activeInvites.map(async (invite) => ({
				inviteId: invite._id,
				token: invite.token,
				...(await getInviteContext(ctx, invite)),
			})),
		);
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
		const email = normalizeEmail(args.email);

		const pendingInvites = await getActivePendingInvites(ctx, args.householdId);
		if (
			pendingInvites.some(
				(invite) => invite.email && normalizeEmail(invite.email) === email,
			)
		) {
			throw new ConvexError("An active invite already exists for this email");
		}

		const token = crypto.randomUUID();
		const now = Date.now();
		await ctx.db.insert("invites", {
			householdId: args.householdId,
			email,
			token,
			role: args.role,
			status: "pending",
			createdBy: membership.userId,
			createdAt: now,
			expiresAt: now + INVITE_EXPIRATION_MS,
		});

		const household = await ctx.db.get(args.householdId);
		const inviter = await ctx.db.get(membership.userId);

		await ctx.runMutation(internal.email.sendInviteEmail, {
			to: email,
			householdName: household!.name,
			inviterName: inviter?.name,
			token,
		});

		return token;
	},
});

export const resendPendingInvite = mutation({
	args: {
		householdId: v.id("households"),
		inviteId: v.id("invites"),
	},
	handler: async (ctx, args) => {
		await requireHouseholdOwner(ctx, args.householdId);

		const invite = await ctx.db.get(args.inviteId);
		if (!invite || invite.householdId !== args.householdId) {
			throw new ConvexError("Invite not found");
		}
		if (!invite.email) {
			throw new ConvexError("This invite cannot be resent by email");
		}
		if (invite.status !== "pending") {
			throw new ConvexError("This invite is no longer pending");
		}
		if (invite.expiresAt < Date.now()) {
			throw new ConvexError(
				"This invite has expired. Send a new invite instead.",
			);
		}

		const household = await ctx.db.get(args.householdId);
		const inviter = await ctx.db.get(invite.createdBy);
		const expiresAt = Date.now() + INVITE_EXPIRATION_MS;

		await ctx.db.patch(invite._id, { expiresAt });
		await ctx.runMutation(internal.email.sendInviteEmail, {
			to: invite.email,
			householdName: household?.name ?? "Household",
			inviterName: inviter?.name,
			token: invite.token,
		});

		return { inviteId: invite._id, expiresAt };
	},
});

export const revokePendingInvite = mutation({
	args: {
		householdId: v.id("households"),
		inviteId: v.id("invites"),
	},
	handler: async (ctx, args) => {
		await requireHouseholdOwner(ctx, args.householdId);

		const invite = await ctx.db.get(args.inviteId);
		if (!invite || invite.householdId !== args.householdId) {
			throw new ConvexError("Invite not found");
		}
		if (invite.status !== "pending") {
			throw new ConvexError("This invite is no longer pending");
		}

		await ctx.db.patch(invite._id, { status: "revoked" });
		return invite._id;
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
		if (!tokenDoc) {
			throw new ConvexError(
				"We couldn't find that invite. Check the link or ask for a new one.",
			);
		}
		if (tokenDoc.status === "pending" && tokenDoc.expiresAt < Date.now()) {
			throw new ConvexError(
				"This invite has expired. Ask the household owner to send a new one.",
			);
		}
		if (tokenDoc.status === "accepted") {
			throw new ConvexError("This invite has already been used.");
		}
		if (tokenDoc.status === "revoked" || tokenDoc.status === "expired") {
			throw new ConvexError(
				"This invite is no longer active. Ask the household owner to send a new one.",
			);
		}
		if (tokenDoc.status !== "pending") {
			throw new ConvexError("This invite is no longer active.");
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
