import { Resend } from "@convex-dev/resend";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import { escapeHtml } from "./lib/html";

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
		const acceptUrl = new URL("/accept-invite", siteUrl);
		acceptUrl.searchParams.set("token", args.token);
		const acceptUrlText = acceptUrl.toString();
		const inviterText = args.inviterName
			? `${args.inviterName} has`
			: "You've been";
		const safeHouseholdName = escapeHtml(args.householdName);
		const safeInviterText = escapeHtml(inviterText);
		const safeAcceptUrl = escapeHtml(acceptUrlText);

		// TODO: Convert this to a Resend template (or better email content)
		await resend.sendEmail(ctx, {
			from: process.env.INVITE_EMAIL_FROM ?? DEFAULT_INVITE_EMAIL_FROM,
			to: args.to,
			subject: `You're invited to join ${args.householdName} on Solenne`,
			html: `<p>${safeInviterText} invited you to join <strong>${safeHouseholdName}</strong> on Solenne.</p><p><a href="${safeAcceptUrl}">Accept invitation</a></p>`,
			text: `${inviterText} invited you to join ${args.householdName} on Solenne.\n\nAccept: ${acceptUrlText}`,
		});
	},
});
