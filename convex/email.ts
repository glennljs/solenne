import { WEB_APP_URL } from "@solenne/constants";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalMutation } from "./_generated/server";

export const sendInviteEmail = internalMutation({
	args: {
		inviteId: v.id("invites"),
		householdId: v.id("households"),
		to: v.string(),
		householdName: v.string(),
		inviterName: v.optional(v.string()),
		token: v.string(),
		idempotencyKey: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const siteUrl = env.SITE_URL ?? WEB_APP_URL;
		const acceptUrl = new URL("/accept-invite", siteUrl);
		acceptUrl.searchParams.set("token", args.token);

		await ctx.runMutation(internal.notifications.enqueue, {
			type: "invite",
			idempotencyKey: args.idempotencyKey ?? `invite:${args.inviteId}`,
			householdId: args.householdId,
			inviteId: args.inviteId,
			metadata: {
				email: args.to,
				householdName: args.householdName,
				inviterName: args.inviterName,
				acceptUrl: acceptUrl.toString(),
			},
		});
		await ctx.runMutation(internal.notifications.flushEmailQueue, { limit: 5 });
	},
});

/**
 * @deprecated The public waitlist is closed, so follow-up emails are no longer
 * sent. Keep this internal mutation as a no-op for older scheduled or deployed
 * callers that may still reference it.
 */
export const sendWaitlistFollowUp = internalMutation({
	args: {
		to: v.string(),
		templateId: v.string(),
	},
	handler: () => null,
});
