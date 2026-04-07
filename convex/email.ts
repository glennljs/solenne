import { Resend } from "@convex-dev/resend";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation } from "./_generated/server";

export const resend = new Resend(components.resend, { testMode: false });
const DEFAULT_INVITE_EMAIL_FROM = "Solenne <noreply@solenne.life>";

export const sendInviteEmail = internalMutation({
	args: {
		to: v.string(),
		householdName: v.string(),
		inviterName: v.optional(v.string()),
		token: v.string(),
	},
	handler: async (ctx, args) => {
		const siteUrl = process.env.SITE_URL ?? "https://app.solenne.life";
		const acceptUrl = `${siteUrl}/onboarding?token=${args.token}`;
		const inviterText = args.inviterName
			? `${args.inviterName} has`
			: "You've been";

		// TODO: Convert this to a Resend template (or better email content)
		await resend.sendEmail(ctx, {
			from: process.env.INVITE_EMAIL_FROM ?? DEFAULT_INVITE_EMAIL_FROM,
			to: args.to,
			subject: `You're invited to join ${args.householdName} on Solenne`,
			html: `<p>${inviterText} invited you to join <strong>${args.householdName}</strong> on Solenne.</p><p><a href="${acceptUrl}">Accept invitation</a></p><p>Or copy this token: <code>${args.token}</code></p>`,
			text: `${inviterText} invited you to join ${args.householdName} on Solenne.\n\nAccept: ${acceptUrl}\n\nOr token: ${args.token}`,
		});
	},
});
