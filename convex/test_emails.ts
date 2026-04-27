// TEMPORARY: remove this file (and the matching UI in
// apps/web/src/components/routes/settings/EmailPreviewTestSection.tsx)
// before shipping. Sends a fake version of each notification email to the
// authenticated user so designs can be verified end-to-end.

import { Resend } from "@convex-dev/resend";
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { mutation } from "./_generated/server";
import { requireUser } from "./lib/helpers";
import {
	type EmailItemRow,
	renderNotificationEmail,
} from "./lib/notification_email_templates";

const resend = new Resend(components.resend, { testMode: false });

const DEFAULT_EMAIL_FROM = "Solenne <noreply@solenne.life>";
const DEFAULT_UPDATES_EMAIL_FROM = "Solenne <updates@solenne.life>";

const previewType = v.union(
	v.literal("invite"),
	v.literal("welcome"),
	v.literal("inviteAccepted"),
	v.literal("reviewAlert"),
	v.literal("ingestionReceipt"),
	v.literal("assignmentAlert"),
	v.literal("dueReminder"),
	v.literal("weeklyDigest"),
);

type PreviewType =
	| "invite"
	| "welcome"
	| "inviteAccepted"
	| "reviewAlert"
	| "ingestionReceipt"
	| "assignmentAlert"
	| "dueReminder"
	| "weeklyDigest";

function getSiteUrl() {
	return process.env.SITE_URL ?? "https://app.solenne.life";
}

function getAppUrl(path = "/") {
	return new URL(path, getSiteUrl()).toString();
}

function getTransactionalFrom() {
	return (
		process.env.TRANSACTIONAL_EMAIL_FROM ??
		process.env.INVITE_EMAIL_FROM ??
		process.env.EMAIL_FROM ??
		DEFAULT_EMAIL_FROM
	);
}

function getNonTransactionalFrom() {
	return process.env.UPDATES_EMAIL_FROM ?? DEFAULT_UPDATES_EMAIL_FROM;
}

function isTransactional(type: PreviewType) {
	return type === "invite" || type === "welcome" || type === "inviteAccepted";
}

function fakeItemRows(type: PreviewType): EmailItemRow[] | undefined {
	switch (type) {
		case "reviewAlert":
			return [
				{
					title: "Field trip permission slip",
					meta: "Due Fri, May 8 · Sam",
				},
				{
					title: "Pediatric appointment confirmation",
					meta: "Wed, May 13, 3:30 PM",
				},
				{
					title: "Soccer practice schedule change",
					meta: "Mon, May 11 · Avery",
				},
			];
		case "ingestionReceipt":
			return [
				{ title: "Pickup change — early dismissal Thursday", meta: "Thu, May 7, 1:15 PM" },
				{ title: "Library books due 5/12", meta: "Due Mon, May 12 · Sam" },
				{ title: "Pay tuition invoice ($420)", meta: "Due Fri, May 15 · Avery" },
				{ title: "RSVP to Mia's birthday party", meta: "Sat, May 17, 2:00 PM" },
			];
		case "assignmentAlert":
			return [
				{
					title: "Pick up dry cleaning",
					meta: "Due Thu, May 7 · You",
				},
			];
		case "dueReminder":
			return [
				{ title: "Field trip permission slip", meta: "Due today · Sam" },
				{ title: "Soccer cleats fitting", meta: "Tomorrow, 4:00 PM · Avery" },
				{ title: "Renew library card", meta: "Due Fri, May 8" },
			];
		case "weeklyDigest":
			return [
				{ title: "Field trip permission slip", meta: "Due Fri, May 8 · Sam" },
				{ title: "Pediatric appointment", meta: "Wed, May 13, 3:30 PM" },
				{ title: "Pay tuition invoice", meta: "Due Fri, May 15 · Avery" },
				{ title: "RSVP to Mia's birthday party", meta: "Sat, May 17, 2:00 PM" },
				{ title: "Renew library card", meta: "Due Mon, May 18" },
			];
		default:
			return undefined;
	}
}

function fakeEvent(type: PreviewType): Doc<"notificationEvents"> {
	const appUrl = getAppUrl("/inbox");
	const householdName = "The Riverside House";
	const base = {
		_id: "preview" as unknown as Doc<"notificationEvents">["_id"],
		_creationTime: Date.now(),
		idempotencyKey: `preview:${type}:${Date.now()}`,
		status: "pending" as const,
		transactional: isTransactional(type),
		createdAt: Date.now(),
		updatedAt: Date.now(),
	};

	switch (type) {
		case "invite":
			return {
				...base,
				type: "invite",
				metadata: {
					householdName,
					inviterName: "Avery",
					acceptUrl: `${appUrl.replace(/\/inbox$/, "")}/invites/preview-token`,
					appUrl,
				},
			} as Doc<"notificationEvents">;
		case "welcome":
			return {
				...base,
				type: "welcome",
				metadata: { householdName, appUrl },
			} as Doc<"notificationEvents">;
		case "inviteAccepted":
			return {
				...base,
				type: "inviteAccepted",
				metadata: {
					householdName,
					recipientName: "Sam",
					appUrl,
				},
			} as Doc<"notificationEvents">;
		case "reviewAlert":
			return {
				...base,
				type: "reviewAlert",
				metadata: {
					householdName,
					reviewCount: 3,
					totalCount: 3,
					candidateTitles: [
						"Field trip permission slip — due Friday",
						"Pediatric appointment confirmation",
						"Soccer practice schedule change",
					],
					appUrl,
				},
			} as Doc<"notificationEvents">;
		case "ingestionReceipt":
			return {
				...base,
				type: "ingestionReceipt",
				metadata: {
					householdName,
					totalCount: 4,
					candidateTitles: [
						"Pickup change — early dismissal Thursday",
						"Library books due 5/12",
						"Pay tuition invoice ($420)",
						"RSVP to Mia's birthday party",
					],
					appUrl,
				},
			} as Doc<"notificationEvents">;
		case "assignmentAlert":
			return {
				...base,
				type: "assignmentAlert",
				metadata: {
					householdName,
					itemTitle: "Pick up dry cleaning",
					appUrl,
				},
			} as Doc<"notificationEvents">;
		case "dueReminder":
			return {
				...base,
				type: "dueReminder",
				metadata: {
					householdName,
					dueReminderKind: "summary",
					itemTitles: [
						"Field trip permission slip",
						"Soccer cleats fitting",
						"Renew library card",
					],
					appUrl,
				},
			} as Doc<"notificationEvents">;
		case "weeklyDigest":
			return {
				...base,
				type: "weeklyDigest",
				metadata: {
					householdName,
					itemTitles: [
						"Field trip permission slip",
						"Pediatric appointment Wed",
						"Pay tuition invoice",
						"RSVP to Mia's birthday party",
						"Renew library card",
					],
					appUrl,
				},
			} as Doc<"notificationEvents">;
	}
}

export const sendTestNotificationEmail = mutation({
	args: { type: previewType },
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (!user || !user.email || user.email.trim().length === 0) {
			throw new ConvexError("Your account has no email address");
		}

		const event = fakeEvent(args.type);
		const appUrl = getAppUrl("/inbox");
		const preferencesUrl = `${getAppUrl("/settings")}?tab=notifications`;
		const privacyUrl = process.env.PRIVACY_URL ?? "https://solenne.life/privacy";

		const rendered = renderNotificationEmail({
			event,
			recipientName: user.name,
			recipientEmail: user.email,
			appUrl,
			preferencesUrl,
			privacyUrl,
			itemRows: fakeItemRows(args.type),
		});

		const from = isTransactional(args.type)
			? getTransactionalFrom()
			: getNonTransactionalFrom();

		await resend.sendEmail(ctx, {
			from,
			to: user.email,
			subject: `[TEST] ${rendered.subject}`,
			html: rendered.html,
			text: `[TEST PREVIEW]\n\n${rendered.text}`,
		});

		return { sentTo: user.email, type: args.type };
	},
});
