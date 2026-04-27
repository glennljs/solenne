import { Resend } from "@convex-dev/resend";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import { getGlennFromAddress } from "./lib/email_config";

export const resend = new Resend(components.resend, { testMode: false });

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
		const siteUrl = process.env.SITE_URL ?? "https://app.solenne.life";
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

export const sendWaitlistFollowUp = internalMutation({
	args: {
		to: v.string(),
		templateId: v.string(),
	},
	handler: async (ctx, args) => {
		await resend.sendEmail(ctx, {
			from: getGlennFromAddress(),
			to: args.to,
			template: {
				id: args.templateId,
			},
		});
	},
});
