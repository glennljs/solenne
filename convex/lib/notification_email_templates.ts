import type { Doc } from "../_generated/dataModel";
import { escapeHtml } from "./html";

type RenderedNotificationEmail = {
	subject: string;
	preheader: string;
	html: string;
	text: string;
};

export type EmailItemRow = {
	title: string;
	meta?: string;
};

type RenderArgs = {
	event: Doc<"notificationEvents">;
	recipientName?: string;
	recipientEmail?: string;
	appUrl: string;
	preferencesUrl?: string;
	privacyUrl?: string;
	itemRows?: EmailItemRow[];
};

const brand = "Solenne";
const DEFAULT_PRIVACY_URL = "https://solenne.life/privacy";
const FONT_BODY =
	"'DM Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const FONT_DISPLAY = "'Fraunces',Georgia,serif";

function first(value: string | undefined, fallback: string) {
	const trimmed = value?.trim();
	return trimmed ? trimmed.split(/\s+/)[0] : fallback;
}

function previewList(titles: string[] | undefined, fallback: string) {
	const values = (titles ?? []).map((t) => t.trim()).filter(Boolean);
	if (values.length === 0) return fallback;
	if (values.length === 1) return values[0];
	const remaining = values.length - 1;
	return `${values[0]} and ${remaining} more`;
}

function toItemRows(titles: string[] | undefined): EmailItemRow[] {
	return (titles ?? [])
		.map((title) => ({ title: title.trim() }))
		.filter((row) => row.title.length > 0);
}

function renderRowList(rows: EmailItemRow[] | undefined, max = 5): string {
	const values = (rows ?? [])
		.map((row) => ({
			title: row.title.trim(),
			meta: row.meta?.trim() || undefined,
		}))
		.filter((row) => row.title.length > 0)
		.slice(0, max);
	if (values.length === 0) return "";
	const html = values
		.map((row, index) => {
			const isLast = index === values.length - 1;
			const border = isLast ? "" : "border-bottom:1px solid #e3ddd1;";
			const metaHtml = row.meta
				? `<span style="display:block;font-size:14px;line-height:22px;color:#4a4334;margin-top:4px;">${escapeHtml(
						row.meta,
					)}</span>`
				: "";
			return `<tr><td style="padding:14px 0;${border}"><strong style="display:block;font-family:${FONT_DISPLAY};font-size:16px;line-height:22px;color:#1e1b15;font-weight:500;">${escapeHtml(
				row.title,
			)}</strong>${metaHtml}</td></tr>`;
		})
		.join("");
	return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${html}</table>`;
}

function rowsToTextLines(rows: EmailItemRow[], limit = 5): string {
	return rows
		.slice(0, limit)
		.map((row) => (row.meta ? `${row.title} — ${row.meta}` : row.title))
		.join("\n");
}

function renderSteps(
	steps: { title: string; description: string }[],
	eyebrow?: string,
): string {
	if (steps.length === 0) return "";
	const eyebrowHtml = eyebrow
		? `<p style="margin:0 0 16px 0;font-family:${FONT_BODY};font-size:12px;line-height:18px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#7d7464;">${escapeHtml(
				eyebrow,
			)}</p>`
		: "";
	const rows = steps
		.map((step, index) => {
			const isLast = index === steps.length - 1;
			const border = isLast ? "" : "border-bottom:1px solid #e3ddd1;";
			return `<tr><td style="padding:14px 0;${border}"><strong style="display:block;font-family:${FONT_DISPLAY};font-size:16px;color:#1e1b15;font-weight:500;">${
				index + 1
			}. ${escapeHtml(step.title)}</strong><span style="display:block;font-size:14px;line-height:22px;color:#4a4334;margin-top:4px;">${escapeHtml(
				step.description,
			)}</span></td></tr>`;
		})
		.join("");
	return `${eyebrowHtml}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`;
}

function renderShell(args: {
	title: string;
	preheader: string;
	headline: string;
	intro: string;
	sectionHtml?: string;
	ctaUrl: string;
	ctaLabel: string;
	signoff?: string;
	preferencesUrl?: string;
	privacyUrl?: string;
	recipientEmail?: string;
}) {
	const safeTitle = escapeHtml(args.title);
	const safePreheader = escapeHtml(args.preheader);
	const safeCtaUrl = escapeHtml(args.ctaUrl);
	const safeCtaLabel = escapeHtml(args.ctaLabel);

	const footerLinks: string[] = [];
	if (args.preferencesUrl) {
		footerLinks.push(
			`<a href="${escapeHtml(
				args.preferencesUrl,
			)}" style="color:#7d7464;text-decoration:underline;">manage email settings</a>`,
		);
	}
	if (args.privacyUrl) {
		footerLinks.push(
			`<a href="${escapeHtml(
				args.privacyUrl,
			)}" style="color:#7d7464;text-decoration:underline;">privacy</a>`,
		);
	}
	const footerLinksHtml = footerLinks.length
		? `<p style="margin:18px 0 0 0;font-size:12px;line-height:18px;color:#7d7464;">${footerLinks.join(
				" · ",
			)}</p>`
		: "";
	const recipientLineHtml = args.recipientEmail
		? `<p style="margin:6px 0 0 0;font-size:12px;line-height:18px;color:#7d7464;">Sent to ${escapeHtml(
				args.recipientEmail,
			)}.</p>`
		: "";

	return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${safeTitle}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
    <style>
      @media (max-width: 600px) {
        .container { width: 100% !important; }
        .px { padding-left: 24px !important; padding-right: 24px !important; }
        .h1 { font-size: 26px !important; line-height: 32px !important; }
      }
      a { color: #1e1b15; }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#faf8f3;font-family:${FONT_BODY};color:#1e1b15;">
    <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#faf8f3;">${safePreheader}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#faf8f3;">
      <tr>
        <td align="center" style="padding:40px 16px;">
          <table role="presentation" class="container" width="560" cellpadding="0" cellspacing="0" border="0" style="width:560px;max-width:560px;background-color:#ffffff;border:1px solid #e3ddd1;border-radius:16px;overflow:hidden;">
            <tr><td class="px" style="padding:40px 48px 0 48px;"><span style="font-family:${FONT_DISPLAY};font-size:20px;font-weight:600;letter-spacing:-0.01em;color:#1e1b15;">${brand}</span></td></tr>
            <tr>
              <td class="px" style="padding:32px 48px 8px 48px;">
                <h1 class="h1" style="margin:0 0 16px 0;font-family:${FONT_DISPLAY};font-size:30px;line-height:38px;font-weight:500;letter-spacing:-0.02em;color:#1e1b15;">${escapeHtml(
									args.headline,
								)}</h1>
                <p style="margin:0;font-size:16px;line-height:26px;color:#4a4334;">${escapeHtml(
									args.intro,
								)}</p>
              </td>
            </tr>
            ${
							args.sectionHtml
								? `<tr><td class="px" style="padding:24px 48px 0 48px;">${args.sectionHtml}</td></tr>`
								: ""
						}
            <tr>
              <td class="px" align="left" style="padding:24px 48px 8px 48px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background-color:#1e1b15;border-radius:10px;mso-padding-alt:14px 24px;mso-line-height-rule:exactly;"><a href="${safeCtaUrl}" style="display:inline-block;padding:14px 24px;font-family:${FONT_BODY};font-size:15px;line-height:18px;font-weight:600;color:#faf8f3;text-decoration:none;letter-spacing:-0.01em;">${safeCtaLabel}</a></td></tr></table>
              </td>
            </tr>
            <tr>
              <td class="px" style="padding:32px 48px 40px 48px;">
                <p style="margin:0;font-size:14px;line-height:22px;color:#4a4334;">${escapeHtml(
									args.signoff ?? "Reply to this email if something looks off.",
								)}</p>
                <p style="margin:16px 0 0 0;font-family:${FONT_DISPLAY};font-size:14px;line-height:22px;color:#4a4334;">— The Solenne team</p>
                ${footerLinksHtml}
                ${recipientLineHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function withFooterText(text: string, preferencesUrl?: string) {
	if (!preferencesUrl) return text;
	return `${text}\n\nManage email settings: ${preferencesUrl}`;
}

function householdPhrase(metadata: { householdName?: string }) {
	const explicit = metadata.householdName?.trim();
	return {
		name: explicit && explicit.length > 0 ? explicit : "your household",
		isExplicit: Boolean(explicit && explicit.length > 0),
	};
}

export function renderNotificationEmail(
	args: RenderArgs,
): RenderedNotificationEmail {
	const metadata = args.event.metadata;
	const recipient = first(args.recipientName, "there");
	const { name: householdName, isExplicit: hasHouseholdName } =
		householdPhrase(metadata);
	const appUrl = metadata.appUrl ?? args.appUrl;
	const preferencesUrl =
		args.preferencesUrl ?? `${appUrl}/settings?tab=notifications`;
	const privacyUrl = args.privacyUrl ?? DEFAULT_PRIVACY_URL;
	const recipientEmail = args.recipientEmail;

	const baseFooter = {
		privacyUrl,
		recipientEmail,
	};

	if (args.event.type === "invite") {
		const acceptUrl = metadata.acceptUrl ?? appUrl;
		const inviter = metadata.inviterName
			? `${metadata.inviterName} invited you`
			: "You have been invited";
		const subject = `You're invited to join ${householdName} on Solenne`;
		const preheader = `Open Solenne to join ${householdName}.`;
		const intro = `${inviter} to join ${householdName} on Solenne.`;
		return {
			subject,
			preheader,
			html: renderShell({
				title: subject,
				preheader,
				headline: `Join ${householdName}`,
				intro,
				ctaUrl: acceptUrl,
				ctaLabel: "Accept invitation",
				signoff: "This invite link is private to you.",
				...baseFooter,
			}),
			text: `${intro}\n\nAccept invitation: ${acceptUrl}`,
		};
	}

	if (args.event.type === "welcome") {
		const subject = "Welcome to Solenne";
		const preheader = "Start with forwarding setup or invite another adult.";
		const intro = `Welcome, ${recipient}. Solenne gives ${householdName} one shared place for family logistics.`;
		return {
			subject,
			preheader,
			html: renderShell({
				title: subject,
				preheader,
				headline: `Welcome, ${recipient}.`,
				intro,
				sectionHtml: renderSteps(
					[
						{
							title: "Set up email forwarding",
							description:
								"Solenne pulls action items from your inbox so the day's plan finds you.",
						},
						{
							title: "Open today's view",
							description:
								"Tasks, events, deadlines, and pickups — sorted for the day.",
						},
						{
							title: "Invite another adult",
							description:
								"Share the plan when you're ready. Solenne learns as you go.",
						},
					],
					"Get started",
				),
				ctaUrl: appUrl,
				ctaLabel: "Open Solenne",
				signoff:
					"Questions, ideas, or just want to say hi? Reply to this email — it goes straight to us.",
				...baseFooter,
			}),
			text: `${intro}\n\nStart here: ${appUrl}`,
		};
	}

	if (args.event.type === "inviteAccepted") {
		const joinedName = metadata.recipientName ?? "Your invitee";
		const subject = `${joinedName} joined ${householdName}`;
		const preheader = `${joinedName} is now part of ${householdName}.`;
		const intro = `${joinedName} accepted the invitation and can now see ${householdName}'s shared plan.`;
		return {
			subject,
			preheader,
			html: renderShell({
				title: subject,
				preheader,
				headline: `${joinedName} joined`,
				intro,
				ctaUrl: appUrl,
				ctaLabel: "Open household",
				...baseFooter,
			}),
			text: `${intro}\n\nOpen household: ${appUrl}`,
		};
	}

	if (args.event.type === "reviewAlert") {
		const count = metadata.reviewCount ?? metadata.totalCount ?? 1;
		const subject =
			count === 1
				? "One new item needs review"
				: `${count} new items need review`;
		const rows = args.itemRows ?? toItemRows(metadata.candidateTitles);
		const titles = rows.map((row) => row.title);
		const preheader = previewList(
			titles,
			`Review what Solenne found for ${householdName}.`,
		);
		const headline = hasHouseholdName
			? count === 1
				? `Needs review in ${householdName}`
				: `${count} items need review in ${householdName}`
			: subject;
		const intro = `Solenne found ${count} new ${
			count === 1 ? "item" : "items"
		} from forwarded email that ${count === 1 ? "needs" : "need"} review.`;
		const text = `${intro}\n\n${rowsToTextLines(rows, 3)}\n\nReview items: ${appUrl}`;
		return {
			subject,
			preheader,
			html: renderShell({
				title: subject,
				preheader,
				headline,
				intro,
				sectionHtml: renderRowList(rows),
				ctaUrl: appUrl,
				ctaLabel: "Review items",
				preferencesUrl,
				...baseFooter,
			}),
			text: withFooterText(text, preferencesUrl),
		};
	}

	if (args.event.type === "ingestionReceipt") {
		const count = metadata.totalCount ?? metadata.candidateIds?.length ?? 1;
		const subject =
			count === 1
				? "1 item added from your forwarded email"
				: `${count} items added from your forwarded email`;
		const preheader = `Open Solenne to review what was added for ${householdName}.`;
		const intro = `Solenne processed your forwarded email and added ${count} ${
			count === 1 ? "item" : "items"
		} for ${householdName}.`;
		const rows =
			args.itemRows ??
			toItemRows(metadata.candidateTitles ?? metadata.itemTitles);
		const text = `${intro}\n\n${rowsToTextLines(rows)}\n\nReview in Solenne: ${appUrl}`;
		return {
			subject,
			preheader,
			html: renderShell({
				title: subject,
				preheader,
				headline: hasHouseholdName
					? `Added to ${householdName}`
					: "Forwarded email processed",
				intro,
				sectionHtml: renderRowList(rows),
				ctaUrl: appUrl,
				ctaLabel: "Review in Solenne",
				signoff:
					"You received this because email was forwarded to your Solenne inbox.",
				preferencesUrl,
				...baseFooter,
			}),
			text: withFooterText(text, preferencesUrl),
		};
	}

	if (args.event.type === "assignmentAlert") {
		const rows = args.itemRows ?? [];
		const primary = rows[0];
		const itemTitle = primary?.title ?? metadata.itemTitle ?? "an item";
		const subject = `Assigned to you: ${itemTitle}`;
		const preheader = primary?.meta
			? `${itemTitle} · ${primary.meta}`
			: `${itemTitle} is now yours in Solenne.`;
		const intro = `You were assigned ${itemTitle} in ${householdName}.`;
		const sectionHtml = primary?.meta
			? renderRowList([primary])
			: undefined;
		return {
			subject,
			preheader,
			html: renderShell({
				title: subject,
				preheader,
				headline: "Assigned to you",
				intro,
				sectionHtml,
				ctaUrl: appUrl,
				ctaLabel: "Open item",
				preferencesUrl,
				...baseFooter,
			}),
			text: withFooterText(
				primary?.meta
					? `${intro}\n\n${itemTitle} — ${primary.meta}\n\nOpen item: ${appUrl}`
					: `${intro}\n\nOpen item: ${appUrl}`,
				preferencesUrl,
			),
		};
	}

	if (args.event.type === "dueReminder") {
		const fallbackTitles = metadata.itemTitles ?? [
			metadata.itemTitle ?? "Household item",
		];
		const rows = args.itemRows ?? toItemRows(fallbackTitles);
		const titles = rows.map((row) => row.title);
		const count = titles.length;
		const subject =
			count === 1
				? `Reminder: ${titles[0]}`
				: `${count} household items need attention`;
		const preheader = previewList(titles, "Open Solenne for details.");
		const headline = hasHouseholdName
			? count === 1
				? `Due soon in ${householdName}`
				: `${count} due soon in ${householdName}`
			: count === 1
				? "Due soon"
				: `${count} due soon`;
		const intro =
			count === 1
				? `${titles[0]} needs attention in ${householdName}.`
				: `${count} items need attention in ${householdName}.`;
		return {
			subject,
			preheader,
			html: renderShell({
				title: subject,
				preheader,
				headline,
				intro,
				sectionHtml: renderRowList(rows),
				ctaUrl: appUrl,
				ctaLabel: "Open Solenne",
				preferencesUrl,
				...baseFooter,
			}),
			text: withFooterText(
				`${intro}\n\n${rowsToTextLines(rows)}\n\nOpen Solenne: ${appUrl}`,
				preferencesUrl,
			),
		};
	}

	const rows = args.itemRows ?? toItemRows(metadata.itemTitles);
	const titles = rows.map((row) => row.title);
	const subject = `This week in ${householdName}`;
	const preheader =
		titles.length > 0
			? previewList(titles, "A short recap of what is due, waiting, and done.")
			: "A short recap of what is due, waiting, and done.";
	const intro = `Here is the weekly household recap for ${householdName}.`;
	return {
		subject,
		preheader,
		html: renderShell({
			title: subject,
			preheader,
			headline: hasHouseholdName
				? `This week in ${householdName}`
				: "This week in Solenne",
			intro,
			sectionHtml: renderRowList(rows),
			ctaUrl: appUrl,
			ctaLabel: "Open Solenne",
			preferencesUrl,
			...baseFooter,
		}),
		text: withFooterText(
			`${intro}\n\n${rowsToTextLines(rows)}\n\nOpen Solenne: ${appUrl}`,
			preferencesUrl,
		),
	};
}
