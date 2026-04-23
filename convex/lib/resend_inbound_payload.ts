import type { Infer } from "convex/values";
import { v } from "convex/values";

const resendInboundAttachmentValidator = v.object({
	id: v.string(),
	filename: v.optional(v.string()),
	content_type: v.optional(v.string()),
	content_disposition: v.optional(v.string()),
	content_id: v.optional(v.string()),
});

export const resendInboundEmailEventValidator = v.object({
	type: v.literal("email.received"),
	created_at: v.optional(v.string()),
	data: v.object({
		email_id: v.string(),
		created_at: v.optional(v.string()),
		from: v.optional(v.string()),
		to: v.optional(v.array(v.string())),
		bcc: v.optional(v.array(v.string())),
		cc: v.optional(v.array(v.string())),
		message_id: v.optional(v.string()),
		subject: v.optional(v.string()),
		attachments: v.optional(v.array(resendInboundAttachmentValidator)),
	}),
});

export type ResendInboundEmailEvent = Infer<
	typeof resendInboundEmailEventValidator
>;

export type ResendInboundWebhookParseResult =
	| { kind: "emailReceived"; event: ResendInboundEmailEvent }
	| { kind: "ignoredEvent" }
	| { kind: "invalidEmailReceivedEvent" };

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
	return typeof value === "string" ? value : undefined;
}

function isOptionalString(value: unknown): boolean {
	return value === undefined || typeof value === "string";
}

function optionalStringArray(value: unknown): string[] | undefined {
	if (value === undefined) return undefined;
	if (!Array.isArray(value)) return undefined;
	if (!value.every((item) => typeof item === "string")) return undefined;
	return value;
}

function optionalAttachments(
	value: unknown,
): ResendInboundEmailEvent["data"]["attachments"] | undefined {
	if (value === undefined) return undefined;
	if (!Array.isArray(value)) return undefined;

	const attachments = value.map((item) => {
		if (!isRecord(item) || typeof item.id !== "string") return null;
		if (
			!isOptionalString(item.filename) ||
			!isOptionalString(item.content_type) ||
			!isOptionalString(item.content_disposition) ||
			!isOptionalString(item.content_id)
		) {
			return null;
		}
		return {
			id: item.id,
			filename: optionalString(item.filename),
			content_type: optionalString(item.content_type),
			content_disposition: optionalString(item.content_disposition),
			content_id: optionalString(item.content_id),
		};
	});
	if (attachments.some((item) => item === null)) return undefined;

	return attachments as ResendInboundEmailEvent["data"]["attachments"];
}

function omitUndefined<T extends Record<string, unknown>>(value: T): T {
	return Object.fromEntries(
		Object.entries(value).filter(([, fieldValue]) => fieldValue !== undefined),
	) as T;
}

export function parseResendInboundWebhookEvent(
	value: unknown,
): ResendInboundWebhookParseResult {
	if (!isRecord(value)) return { kind: "invalidEmailReceivedEvent" };
	if (value.type !== "email.received") return { kind: "ignoredEvent" };
	if (!isRecord(value.data)) return { kind: "invalidEmailReceivedEvent" };

	const emailId = value.data.email_id;
	if (typeof emailId !== "string" || emailId.length === 0) {
		return { kind: "invalidEmailReceivedEvent" };
	}

	const to = optionalStringArray(value.data.to);
	const bcc = optionalStringArray(value.data.bcc);
	const cc = optionalStringArray(value.data.cc);
	const attachments = optionalAttachments(value.data.attachments);
	if (
		!isOptionalString(value.created_at) ||
		!isOptionalString(value.data.created_at) ||
		!isOptionalString(value.data.from) ||
		!isOptionalString(value.data.message_id) ||
		!isOptionalString(value.data.subject) ||
		(value.data.to !== undefined && to === undefined) ||
		(value.data.bcc !== undefined && bcc === undefined) ||
		(value.data.cc !== undefined && cc === undefined) ||
		(value.data.attachments !== undefined && attachments === undefined)
	) {
		return { kind: "invalidEmailReceivedEvent" };
	}

	return {
		kind: "emailReceived",
		event: omitUndefined({
			type: "email.received",
			created_at: optionalString(value.created_at),
			data: omitUndefined({
				email_id: emailId,
				created_at: optionalString(value.data.created_at),
				from: optionalString(value.data.from),
				to,
				bcc,
				cc,
				message_id: optionalString(value.data.message_id),
				subject: optionalString(value.data.subject),
				attachments,
			}),
		}),
	};
}
