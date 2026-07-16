import type { Doc } from "../_generated/dataModel";
import { getSupportEmail } from "./email_config";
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

const MAX_LIST_ROWS = 5;

function first(value: string | undefined, fallback: string) {
	const trimmed = value?.trim();
	return trimmed ? trimmed.split(/\s+/)[0] : fallback;
}

function householdPhrase(metadata: { householdName?: string }) {
	const explicit = metadata.householdName?.trim();
	return {
		name: explicit && explicit.length > 0 ? explicit : "your household",
		isExplicit: Boolean(explicit && explicit.length > 0),
	};
}

function previewList(titles: string[], fallback: string) {
	const values = titles.map((t) => t.trim()).filter(Boolean);
	if (values.length === 0) return fallback;
	if (values.length === 1) return values[0];
	return `${values[0]} and ${values.length - 1} more`;
}

function rowsFromTitles(titles: string[] | undefined): EmailItemRow[] {
	return (titles ?? [])
		.map((title) => ({ title: title.trim() }))
		.filter((row) => row.title.length > 0);
}

function cleanRows(
	rows: EmailItemRow[] | undefined,
	max = MAX_LIST_ROWS,
): EmailItemRow[] {
	return (rows ?? [])
		.map((row) => ({
			title: row.title.trim(),
			meta: row.meta?.trim() || undefined,
		}))
		.filter((row) => row.title.length > 0)
		.slice(0, max);
}

function bulletText(row: EmailItemRow) {
	return row.meta ? `${row.title}, ${row.meta}` : row.title;
}

function rowsToTextLines(rows: EmailItemRow[]): string {
	return rows.map((row) => `• ${bulletText(row)}`).join("\n");
}

function escapeWithLinks(text: string): string {
	return escapeHtml(text).replace(
		/(https?:\/\/[^\s<>"]+)|([\w._%+-]+@[\w.-]+\.[A-Za-z]{2,})/g,
		(match, url, email) => {
			if (url) return `<a href="${url}">${url}</a>`;
			if (email) return `<a href="mailto:${email}">${email}</a>`;
			return match;
		},
	);
}

type Block =
	| { kind: "p"; text: string }
	| { kind: "link"; label: string; url: string }
	| { kind: "list"; rows: EmailItemRow[] }
	| { kind: "settings"; url: string };

function renderHtml(blocks: Block[]): string {
	const parts: string[] = [];
	for (const block of blocks) {
		if (block.kind === "p") {
			if (block.text.trim().length === 0) continue;
			parts.push(`<div>${escapeWithLinks(block.text)}</div>`);
			parts.push("<div><br></div>");
		} else if (block.kind === "link") {
			const safeUrl = escapeHtml(block.url);
			const safeLabel = escapeHtml(block.label);
			parts.push(`<div><a href="${safeUrl}">${safeLabel}</a></div>`);
			parts.push("<div><br></div>");
		} else if (block.kind === "list") {
			const rows = cleanRows(block.rows);
			if (rows.length === 0) continue;
			for (const row of rows) {
				parts.push(`<div>${escapeHtml(`• ${bulletText(row)}`)}</div>`);
			}
			parts.push("<div><br></div>");
		} else if (block.kind === "settings") {
			const safe = escapeHtml(block.url);
			parts.push(`<div><a href="${safe}">Manage email settings</a></div>`);
			parts.push("<div><br></div>");
		}
	}
	return `<div dir="ltr">${parts.join("")}</div>`;
}

function renderText(blocks: Block[]): string {
	const parts: string[] = [];
	for (const block of blocks) {
		if (block.kind === "p") {
			if (block.text.trim().length === 0) continue;
			parts.push(block.text);
		} else if (block.kind === "link") {
			parts.push(`${block.label}: ${block.url}`);
		} else if (block.kind === "list") {
			const rows = cleanRows(block.rows);
			if (rows.length === 0) continue;
			parts.push(rowsToTextLines(rows));
		} else if (block.kind === "settings") {
			parts.push(`Manage email settings: ${block.url}`);
		}
	}
	return parts.join("\n\n");
}

function buildEmail(args: {
	subject: string;
	preheader: string;
	blocks: Block[];
}): RenderedNotificationEmail {
	return {
		subject: args.subject,
		preheader: args.preheader,
		html: renderHtml(args.blocks),
		text: renderText(args.blocks),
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

	const greeting = `Hi ${recipient},`;
	const signoff = "The Solenne team";

	if (args.event.type === "welcome") {
		const subject = "Welcome to Solenne";
		const forwardingAddress = metadata.forwardingAddress?.trim();
		const forwardingParagraph = forwardingAddress
			? `The quickest way in: forward an email to ${forwardingAddress} and watch it land as a real item in ${householdName}. That's the whole loop.`
			: `The quickest way in: open Solenne, set up email forwarding for ${householdName}, then forward something and watch it land as a real item. That's the whole loop.`;
		const intro = `I'm Glenn, the person building Solenne. Thanks for trying it this early. It really does mean a lot.`;
		const blocks: Block[] = [
			{ kind: "p", text: `Hi ${recipient},` },
			{ kind: "p", text: intro },
			{ kind: "p", text: forwardingParagraph },
			{
				kind: "p",
				text: `If anything is broken, weird, or just confusing, please reply to this email. It goes straight to me.`,
			},
			{ kind: "link", label: "Open Solenne", url: appUrl },
			{ kind: "p", text: `Glenn, Founder of Solenne` },
		];
		return {
			subject,
			preheader: intro,
			html: renderHtml(blocks),
			text: renderText(blocks),
		};
	}

	if (args.event.type === "invite") {
		const acceptUrl = metadata.acceptUrl ?? appUrl;
		const subject = `You're invited to join ${householdName} on Solenne`;
		const intro = metadata.inviterName
			? `${metadata.inviterName} invited you to join ${householdName} on Solenne.`
			: `You've been invited to join ${householdName} on Solenne.`;
		return buildEmail({
			subject,
			preheader: intro,
			blocks: [
				{ kind: "p", text: greeting },
				{ kind: "p", text: intro },
				{
					kind: "p",
					text: "Solenne is a calm shared space for the small logistics of running a household — appointments, school stuff, things that need a decision.",
				},
				{ kind: "link", label: "Accept invitation", url: acceptUrl },
				{ kind: "p", text: "This invite link is private to you." },
				{
					kind: "p",
					text: `Questions before you join? Reply to this email or email ${getSupportEmail()}.`,
				},
				{ kind: "p", text: signoff },
			],
		});
	}

	if (args.event.type === "inviteAccepted") {
		const joinedName = metadata.recipientName ?? "Your invitee";
		const subject = `${joinedName} joined ${householdName}`;
		const intro = `${joinedName} accepted the invitation and is now part of ${householdName}.`;
		return buildEmail({
			subject,
			preheader: intro,
			blocks: [
				{ kind: "p", text: greeting },
				{ kind: "p", text: intro },
				{
					kind: "p",
					text: "They can see the shared plan, items, and any forwarded email going forward.",
				},
				{ kind: "link", label: "Open household", url: appUrl },
				{
					kind: "p",
					text: `If this invite looks unexpected, reply to this email or email ${getSupportEmail()}.`,
				},
				{ kind: "p", text: signoff },
			],
		});
	}

	if (args.event.type === "ingestionReceipt") {
		const count = metadata.totalCount ?? metadata.candidateIds?.length ?? 1;
		const rows = cleanRows(
			args.itemRows ??
				rowsFromTitles(metadata.candidateTitles ?? metadata.itemTitles),
		);
		const subject =
			count === 1
				? "One item added from your forwarded email"
				: `${count} items added from your forwarded email`;
		const intro = `Solenne added ${
			count === 1 ? "one item" : `${count} items`
		} to ${householdName} from your forwarded email.`;
		return buildEmail({
			subject,
			preheader: subject,
			blocks: [
				{ kind: "p", text: greeting },
				{ kind: "p", text: intro },
				{ kind: "list", rows },
				{ kind: "link", label: "Review in Solenne", url: appUrl },
				{
					kind: "p",
					text: `If Solenne missed something or got one wrong, reply to this email or email ${getSupportEmail()}.`,
				},
				{ kind: "p", text: signoff },
				{ kind: "settings", url: preferencesUrl },
			],
		});
	}

	if (args.event.type === "previewReceipt") {
		const subjectLine = metadata.messageSubjects?.[0] ?? "your forwarded email";
		const noCandidates = metadata.outcome === "noCandidates";
		const subject = noCandidates
			? "We read your email — nothing to add yet"
			: "We hit a snag with your email";
		const intro = noCandidates
			? `We read “${subjectLine}” and found no dates, deadlines, or to-dos to add yet.`
			: `Something went wrong while processing “${subjectLine}”.`;
		return buildEmail({
			subject,
			preheader: intro,
			blocks: [
				{ kind: "p", text: greeting },
				{ kind: "p", text: intro },
				{
					kind: "p",
					text: noCandidates
						? "Try forwarding a permission slip, fee notice, or event invite."
						: "Please try forwarding it again.",
				},
				{ kind: "p", text: signoff },
				{ kind: "settings", url: preferencesUrl },
			],
		});
	}

	if (args.event.type === "onboardingRecovery") {
		const forwardingAddress = metadata.forwardingAddress ?? "your family inbox";
		const intro = `Your family inbox is ready. Forward any school notice, fee, or invite to ${forwardingAddress} and Solenne pulls out the dates, deadlines, and to-dos.`;
		return buildEmail({
			subject: "Forward one email — Solenne does the rest",
			preheader: "Your family inbox is ready.",
			blocks: [
				{ kind: "p", text: greeting },
				{ kind: "p", text: intro },
				{ kind: "link", label: "Open Solenne", url: appUrl },
				{ kind: "p", text: signoff },
				{ kind: "settings", url: preferencesUrl },
			],
		});
	}

	if (args.event.type === "assignmentAlert") {
		const rows = cleanRows(args.itemRows ?? []);
		const primary = rows[0];
		const itemTitle = primary?.title ?? metadata.itemTitle ?? "an item";
		const subject = `Assigned to you: ${itemTitle}`;
		const intro = `${itemTitle} is now assigned to you in ${householdName}.`;
		const blocks: Block[] = [
			{ kind: "p", text: greeting },
			{ kind: "p", text: intro },
		];
		if (primary?.meta) {
			blocks.push({ kind: "p", text: primary.meta });
		}
		blocks.push({ kind: "link", label: "Open item", url: appUrl });
		blocks.push({
			kind: "p",
			text: `If this was assigned to the wrong person, reply to this email or email ${getSupportEmail()}.`,
		});
		blocks.push({ kind: "p", text: signoff });
		blocks.push({ kind: "settings", url: preferencesUrl });
		return buildEmail({
			subject,
			preheader: primary?.meta ? `${itemTitle} · ${primary.meta}` : intro,
			blocks,
		});
	}

	if (args.event.type === "dueReminder") {
		const fallbackTitles = metadata.itemTitles ?? [
			metadata.itemTitle ?? "Household item",
		];
		const rows = cleanRows(args.itemRows ?? rowsFromTitles(fallbackTitles));
		const titles = rows.map((row) => row.title);
		const count = titles.length || 1;
		const subject =
			count === 1
				? `Reminder: ${titles[0] ?? "Household item"}`
				: `${count} household items need attention`;
		const intro =
			count === 1
				? `${titles[0] ?? "A household item"} is coming up in ${householdName}.`
				: `${count} items are coming up in ${householdName}.`;
		const preheader = titles.length > 0 ? previewList(titles, intro) : intro;
		return buildEmail({
			subject,
			preheader,
			blocks: [
				{ kind: "p", text: greeting },
				{ kind: "p", text: intro },
				{ kind: "list", rows },
				{ kind: "link", label: "Open Solenne", url: appUrl },
				{
					kind: "p",
					text: `If this reminder looks wrong or is not useful, reply to this email or email ${getSupportEmail()}.`,
				},
				{ kind: "p", text: signoff },
				{ kind: "settings", url: preferencesUrl },
			],
		});
	}

	const rows = cleanRows(args.itemRows ?? rowsFromTitles(metadata.itemTitles));
	const titles = rows.map((row) => row.title);
	const subject = hasHouseholdName
		? `This week in ${householdName}`
		: "This week in Solenne";
	const preheader =
		titles.length > 0
			? previewList(titles, "A short recap of what's due, waiting, and done.")
			: "A short recap of what's due, waiting, and done.";
	const intro = hasHouseholdName
		? `Here's what's on the plate for ${householdName} this week.`
		: "Here's what's on the plate this week.";
	return buildEmail({
		subject,
		preheader,
		blocks: [
			{ kind: "p", text: greeting },
			{ kind: "p", text: intro },
			{ kind: "list", rows },
			{ kind: "link", label: "Open Solenne", url: appUrl },
			{
				kind: "p",
				text: `If this recap looks wrong or you want to change what appears here, reply to this email or email ${getSupportEmail()}.`,
			},
			{ kind: "p", text: signoff },
			{ kind: "settings", url: preferencesUrl },
		],
	});
}
