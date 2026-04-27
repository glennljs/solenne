import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	type MutationCtx,
	mutation,
	type QueryCtx,
	query,
} from "./_generated/server";
import { normalizeEmailAddress } from "./lib/email_addresses";
import { requireHouseholdOwner, requireUser } from "./lib/helpers";
import { syncHouseholdMemberProfilesForUser } from "./lib/householdMemberProfiles";

const INVITE_EXPIRATION_MS = 48 * 3_600_000;
const MAX_PENDING_INVITES = 50;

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

function getInviteStatus(invite: Doc<"invites">, now: number) {
	if (invite.status === "pending" && invite.expiresAt < now) {
		return "expired" as const;
	}

	return invite.status;
}

async function getInviteFromHandoff(
	ctx: QueryCtx | MutationCtx,
	inviteHandoffId: string,
) {
	const handoff = await ctx.db
		.query("inviteHandoffs")
		.withIndex("by_handoffId", (q) => q.eq("handoffId", inviteHandoffId))
		.unique();

	if (!handoff || handoff.expiresAt < Date.now()) {
		return null;
	}

	const invite = await ctx.db.get(handoff.inviteId);
	if (!invite) {
		return null;
	}

	return invite;
}

export const prepareInviteRedirect = mutation({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		const now = Date.now();
		const tokenDoc = await ctx.db
			.query("invites")
			.withIndex("by_token", (q) => q.eq("token", args.token))
			.unique();
		if (!tokenDoc) {
			return {
				status: "missing" as const,
			};
		}

		const status = getInviteStatus(tokenDoc, now);
		if (status === "expired" && tokenDoc.status === "pending") {
			await ctx.db.patch(tokenDoc._id, { status: "expired" });
		}

		if (status !== "pending") {
			return {
				status,
			};
		}

		const inviteHandoffId = crypto.randomUUID();
		await ctx.db.insert("inviteHandoffs", {
			inviteId: tokenDoc._id,
			handoffId: inviteHandoffId,
			createdAt: now,
			expiresAt: tokenDoc.expiresAt,
		});

		return {
			status: "pending" as const,
			inviteHandoffId,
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
		const email = normalizeEmailAddress(args.email);

		const pendingInvites = await getActivePendingInvites(ctx, args.householdId);
		if (
			pendingInvites.some(
				(invite) =>
					invite.email && normalizeEmailAddress(invite.email) === email,
			)
		) {
			throw new ConvexError("An active invite already exists for this email");
		}

		const token = crypto.randomUUID();
		const now = Date.now();
		const inviteId = await ctx.db.insert("invites", {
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
			inviteId,
			householdId: args.householdId,
			to: email,
			householdName: household!.name,
			inviterName: inviter?.name,
			token,
		});

		return { inviteId };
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
			inviteId: invite._id,
			householdId: args.householdId,
			to: invite.email,
			householdName: household?.name ?? "Household",
			inviterName: inviter?.name,
			token: invite.token,
			idempotencyKey: `invite:${invite._id}:resend:${expiresAt}`,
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

export const getInviteInfoFromHandoff = query({
	args: { inviteHandoffId: v.string() },
	handler: async (ctx, args) => {
		const invite = await getInviteFromHandoff(ctx, args.inviteHandoffId);
		if (!invite) {
			return {
				status: "missing" as const,
			};
		}

		const context = await getInviteContext(ctx, invite);
		const status = getInviteStatus(invite, Date.now());

		return {
			status,
			...context,
		};
	},
});

export const acceptInvite = mutation({
	args: { inviteHandoffId: v.string(), displayName: v.optional(v.string()) },
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const displayName = args.displayName?.trim();
		let user = await ctx.db.get(userId);
		if (args.displayName) {
			await ctx.db.patch(userId, { name: displayName });
			if (user) {
				user = {
					...user,
					name: displayName,
				};
				await syncHouseholdMemberProfilesForUser(ctx, userId, user);
			} else {
				await syncHouseholdMemberProfilesForUser(ctx, userId);
				user = await ctx.db.get(userId);
			}
		}
		const handoff = await ctx.db
			.query("inviteHandoffs")
			.withIndex("by_handoffId", (q) => q.eq("handoffId", args.inviteHandoffId))
			.unique();
		if (!handoff || handoff.expiresAt < Date.now()) {
			throw new ConvexError(
				"This invite link is no longer active. Reopen the invite email and try again.",
			);
		}
		const invite = await ctx.db.get(handoff.inviteId);
		if (!invite) {
			throw new ConvexError(
				"This invite link is no longer active. Reopen the invite email and try again.",
			);
		}
		const inviteStatus = getInviteStatus(invite, Date.now());
		if (inviteStatus === "expired" && invite.status === "pending") {
			await ctx.db.patch(invite._id, {
				status: "expired",
			});
		}
		if (inviteStatus === "expired") {
			throw new ConvexError(
				"This invite has expired. Ask the household owner to send a new one.",
			);
		}
		if (inviteStatus === "accepted") {
			throw new ConvexError("This invite has already been used.");
		}
		if (inviteStatus === "revoked") {
			throw new ConvexError(
				"This invite is no longer active. Ask the household owner to send a new one.",
			);
		}
		if (inviteStatus !== "pending") {
			throw new ConvexError("This invite is no longer active.");
		}
		await ctx.runMutation(internal.household_members.addMember, {
			householdId: invite.householdId,
			userId,
			userEmail: user?.email,
			userName: displayName ?? user?.name,
			role: invite.role,
		});
		await ctx.db.patch(invite._id, {
			status: "accepted",
			acceptedAt: Date.now(),
			acceptedByUserId: userId,
		});
		const household = await ctx.db.get(invite.householdId);
		await ctx.runMutation(internal.notifications.enqueue, {
			type: "inviteAccepted",
			idempotencyKey: `inviteAccepted:${invite._id}`,
			householdId: invite.householdId,
			userId: invite.createdBy,
			actorUserId: userId,
			inviteId: invite._id,
			metadata: {
				householdName: household?.name ?? "Household",
				recipientName:
					displayName ?? user?.name ?? user?.email ?? "Your invitee",
			},
		});
		await ctx.runMutation(internal.notifications.flushEmailQueue, { limit: 5 });
		await ctx.db.delete(handoff._id);
		return invite.householdId;
	},
});
