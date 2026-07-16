"use node";

import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { env, internalAction } from "./_generated/server";
import { isBillingEnforcementEnabled } from "./billing";
import { normalizeEmailAddress } from "./lib/email_addresses";
import { isSolenneOriginatedInboundEmail } from "./lib/inbound_recursion_guard";
import { resendInboundEmailEventValidator } from "./lib/resend_inbound_payload";

const RESEND_API_BASE_URL = "https://api.resend.com";
const MAX_NORMALIZED_BODY_LENGTH = 100_000;
const MAX_SNIPPET_LENGTH = 280;

type ResendReceivedAttachment = {
	id: string;
	filename?: string | null;
	content_type?: string | null;
	content_disposition?: string | null;
	content_id?: string | null;
};

type ResendReceivedEmail = {
	object: "email";
	id: string;
	to?: string[];
	from?: string;
	created_at?: string;
	subject?: string | null;
	html?: string | null;
	text?: string | null;
	headers?: Record<string, string>;
	bcc?: string[];
	cc?: string[];
	reply_to?: string[];
	message_id?: string | null;
	raw?: {
		download_url?: string;
		expires_at?: string;
	} | null;
	attachments?: ResendReceivedAttachment[];
};

type NormalizedEmail = {
	subject?: string;
	fromName?: string;
	fromAddress?: string;
	replyToAddress?: string;
	toAddresses?: string[];
	ccAddresses?: string[];
	snippet?: string;
	normalizedText?: string;
	normalizedHtml?: string;
	contentTruncated: boolean;
	hasAttachments: boolean;
	attachmentCount: number;
	attachmentDescriptors?: Array<{
		providerAttachmentId: string;
		filename?: string;
		contentType?: string;
		contentDisposition?: string;
		contentId?: string;
	}>;
	sentAt?: number;
	sentAtOffsetMinutes?: number;
	receivedAt: number;
	receivedAtOffsetMinutes?: number;
};

function normalizeEmailList(values: unknown): string[] | undefined {
	if (!Array.isArray(values)) return undefined;
	const normalized = values
		.map((value) =>
			typeof value === "string" ? normalizeEmailAddress(value) : null,
		)
		.filter((value): value is string => value !== null && value.length > 0);
	return normalized.length > 0 ? Array.from(new Set(normalized)) : undefined;
}

function parseDisplayNameAndAddress(value: string): {
	fromName?: string;
	fromAddress?: string;
} {
	const trimmed = value.trim();
	const angleMatch = trimmed.match(/^(.*)<([^<>]+)>$/);
	if (angleMatch) {
		const fromName = angleMatch[1].trim().replace(/^"|"$/g, "");
		return {
			fromName: fromName.length > 0 ? fromName : undefined,
			fromAddress: normalizeEmailAddress(angleMatch[2]),
		};
	}
	return { fromAddress: normalizeEmailAddress(trimmed) };
}

function parseDate(value: string | undefined): number | undefined {
	if (!value) return undefined;
	const parsed = Date.parse(value);
	return Number.isNaN(parsed) ? undefined : parsed;
}

function parseOffsetMinutes(value: string | undefined): number | undefined {
	if (!value) return undefined;
	if (value.endsWith("Z")) return 0;
	const match = value.match(/([+-])(\d{2}):?(\d{2})$/);
	if (!match) return undefined;
	const sign = match[1] === "-" ? -1 : 1;
	return sign * (Number(match[2]) * 60 + Number(match[3]));
}

function trimToLength(
	value: string,
	maxLength: number,
): {
	value: string;
	truncated: boolean;
} {
	if (value.length <= maxLength) {
		return { value, truncated: false };
	}
	return { value: value.slice(0, maxLength), truncated: true };
}

function stripHtml(value: string): string {
	return value
		.replace(/<script[\s\S]*?<\/script>/gi, " ")
		.replace(/<style[\s\S]*?<\/style>/gi, " ")
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function deriveSnippet(text?: string, html?: string): string | undefined {
	const source = text?.trim() || (html ? stripHtml(html) : "");
	if (!source) return undefined;
	return source.slice(0, MAX_SNIPPET_LENGTH);
}

function normalizeReceivedEmail(email: ResendReceivedEmail): NormalizedEmail {
	const receivedAt = parseDate(email.created_at) ?? Date.now();
	const text = email.text ?? undefined;
	const html = email.html ?? undefined;
	const normalizedText = text
		? trimToLength(text, MAX_NORMALIZED_BODY_LENGTH)
		: undefined;
	const normalizedHtml = html
		? trimToLength(html, MAX_NORMALIZED_BODY_LENGTH)
		: undefined;
	const subject = email.subject ?? undefined;
	const from = email.from ? parseDisplayNameAndAddress(email.from) : {};
	const replyToAddress = normalizeEmailList(email.reply_to)?.[0];
	const toAddresses = normalizeEmailList(email.to);
	const ccAddresses = normalizeEmailList(email.cc);
	const attachments = Array.isArray(email.attachments) ? email.attachments : [];
	const attachmentDescriptors = attachments.length
		? attachments.map((attachment) => ({
				providerAttachmentId: attachment.id,
				filename: attachment.filename ?? undefined,
				contentType: attachment.content_type ?? undefined,
				contentDisposition: attachment.content_disposition ?? undefined,
				contentId: attachment.content_id ?? undefined,
			}))
		: undefined;
	const contentTruncated =
		Boolean(normalizedText?.truncated) || Boolean(normalizedHtml?.truncated);

	return {
		subject,
		fromName: from.fromName,
		fromAddress: from.fromAddress,
		replyToAddress,
		toAddresses,
		ccAddresses,
		snippet: deriveSnippet(normalizedText?.value, normalizedHtml?.value),
		normalizedText: normalizedText?.value,
		normalizedHtml: normalizedHtml?.value,
		contentTruncated,
		hasAttachments: attachments.length > 0,
		attachmentCount: attachments.length,
		attachmentDescriptors,
		sentAt: parseDate(email.created_at) ?? receivedAt,
		sentAtOffsetMinutes: parseOffsetMinutes(email.created_at),
		receivedAt,
		receivedAtOffsetMinutes: parseOffsetMinutes(email.created_at),
	};
}

function isSolenneOriginatedEmail(
	email: ResendReceivedEmail,
	normalized: NormalizedEmail,
): boolean {
	return isSolenneOriginatedInboundEmail({
		from: email.from ?? normalized.fromAddress,
		replyTo: normalized.replyToAddress,
		headers: email.headers,
	});
}

async function fetchReceivedEmail(
	emailId: string,
): Promise<ResendReceivedEmail> {
	const response = await fetch(
		`${RESEND_API_BASE_URL}/emails/receiving/${emailId}`,
		{
			method: "GET",
			headers: {
				Authorization: `Bearer ${env.RESEND_API_KEY}`,
			},
		},
	);

	if (!response.ok) {
		const details = await response.text();
		throw new Error(
			`Failed to fetch received email ${emailId}: ${response.status} ${details}`,
		);
	}

	return (await response.json()) as ResendReceivedEmail;
}

export const processInboundEmailEvent = internalAction({
	args: { event: resendInboundEmailEventValidator },
	returns: v.union(
		v.object({ status: v.literal("ignored") }),
		v.object({ status: v.literal("processed"), messageId: v.id("messages") }),
		// Read-only mode: the email was stored but intentionally not processed.
		v.object({ status: v.literal("withheld"), messageId: v.id("messages") }),
	),
	handler: async (
		ctx,
		args,
	): Promise<
		| { status: "ignored" }
		| { status: "processed"; messageId: Id<"messages"> }
		| { status: "withheld"; messageId: Id<"messages"> }
	> => {
		const nowTs = Date.now();
		const event = args.event;
		const emailId = event.data.email_id;

		const recipients =
			event.data.to
				?.map((value) => normalizeEmailAddress(value))
				.filter((value) => value.length > 0) ?? [];

		let source: Doc<"sources"> | null = null;
		for (const recipient of recipients) {
			source = await ctx.runQuery(
				internal.forwarding.getSourceByForwardingAddress,
				{
					forwardingAddress: recipient,
				},
			);
			if (source) break;
		}
		if (!source) {
			return { status: "ignored" as const };
		}

		// In read-only mode (billing enforced, no active entitlement) we still
		// store the email body but skip extraction — the message lands as
		// "withheld" and is drained later by reingest once the household
		// subscribes. Outside enforcement, everything processes normally.
		let canIngestEmail = true;
		if (isBillingEnforcementEnabled()) {
			const access = await ctx.runQuery(
				internal.billing.getAccessForHousehold,
				{
					householdId: source.householdId,
					nowTs,
				},
			);
			canIngestEmail = access.canIngestEmail;
		}

		try {
			const receivedEmail = await fetchReceivedEmail(emailId);
			const normalized = normalizeReceivedEmail(receivedEmail);
			if (isSolenneOriginatedEmail(receivedEmail, normalized)) {
				await ctx.runMutation(internal.forwarding.recordInboundEmailSkip, {
					householdId: source.householdId,
					sourceId: source._id,
					externalMessageId: receivedEmail.id,
					reason: "solenne_sender",
					fromAddress: normalized.fromAddress,
					replyToAddress: normalized.replyToAddress,
					subject: normalized.subject ?? event.data.subject ?? undefined,
					receivedAt: normalized.receivedAt,
				});
				await ctx.runMutation(internal.forwarding.patchForwardingSourceState, {
					sourceId: source._id,
					status: "active",
					lastReceivedAt: normalized.receivedAt,
					nowTs,
				});
				return { status: "ignored" as const };
			}
			const previewReserved = canIngestEmail
				? false
				: (
						await ctx.runMutation(
							internal.billing.tryReservePreviewExtraction,
							{
								householdId: source.householdId,
								sourceId: source._id,
								externalMessageId: receivedEmail.id,
							},
						)
					).reserved;
			const effectiveIngest = canIngestEmail || previewReserved;
			const messageId: Id<"messages"> = await ctx.runMutation(
				internal.forwarding.upsertForwardedMessage,
				{
					householdId: source.householdId,
					sourceId: source._id,
					subject: normalized.subject ?? event.data.subject ?? undefined,
					fromName: normalized.fromName,
					fromAddress: normalized.fromAddress,
					replyToAddress: normalized.replyToAddress,
					toAddresses: normalized.toAddresses,
					ccAddresses: normalized.ccAddresses,
					externalMessageId: receivedEmail.id,
					snippet: normalized.snippet,
					normalizedText: normalized.normalizedText,
					normalizedHtml: normalized.normalizedHtml,
					contentTruncated: normalized.contentTruncated,
					attachmentDescriptors: normalized.attachmentDescriptors ?? [],
					hasAttachments: normalized.hasAttachments,
					attachmentCount: normalized.attachmentCount,
					sentAt: normalized.sentAt,
					sentAtOffsetMinutes: normalized.sentAtOffsetMinutes,
					receivedAt: normalized.receivedAt,
					receivedAtOffsetMinutes: normalized.receivedAtOffsetMinutes,
					processedAt: undefined,
					withheld: !effectiveIngest,
					previewExtraction: previewReserved,
				},
			);

			// Only kick off extraction (attachment download + LLM) when the
			// household can process email. Withheld messages stay stored until a
			// later reingest sweep runs them through onMessageIngested.
			if (effectiveIngest) {
				await ctx.runMutation(internal.ingestion.onMessageIngested, {
					messageId,
				});
			}
			await ctx.runMutation(internal.forwarding.patchForwardingSourceState, {
				sourceId: source._id,
				status: "active",
				lastReceivedAt: normalized.receivedAt,
				nowTs,
			});

			return effectiveIngest
				? { status: "processed" as const, messageId }
				: { status: "withheld" as const, messageId };
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "inbound_processing_failed";
			await ctx.runMutation(internal.forwarding.patchForwardingSourceState, {
				sourceId: source._id,
				status: "error",
				lastError: message,
				lastErrorAt: nowTs,
				nowTs,
			});
			throw error;
		}
	},
});
