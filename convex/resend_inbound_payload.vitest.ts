import { describe, expect, test } from "vitest";
import { parseResendInboundWebhookEvent } from "./lib/resend_inbound_payload";

describe("parseResendInboundWebhookEvent", () => {
	test("normalizes valid email.received events", () => {
		const result = parseResendInboundWebhookEvent({
			type: "email.received",
			created_at: "2026-04-23T12:00:00.000Z",
			data: {
				email_id: "email_123",
				to: ["Family@Inbox.Solenne.Life"],
				subject: "Field trip",
				unused: { provider: "may add fields" },
			},
			unused: "ignored",
		});

		expect(result).toEqual({
			kind: "emailReceived",
			event: {
				type: "email.received",
				created_at: "2026-04-23T12:00:00.000Z",
				data: {
					email_id: "email_123",
					to: ["Family@Inbox.Solenne.Life"],
					subject: "Field trip",
				},
			},
		});
	});

	test("ignores webhook events that are not inbound email deliveries", () => {
		expect(
			parseResendInboundWebhookEvent({
				type: "email.delivered",
				data: { email_id: "email_123" },
			}),
		).toEqual({ kind: "ignoredEvent" });
	});

	test("rejects malformed email.received events", () => {
		expect(
			parseResendInboundWebhookEvent({
				type: "email.received",
				data: { email_id: "email_123", to: ["ok@example.com", 42] },
			}),
		).toEqual({ kind: "invalidEmailReceivedEvent" });

		expect(
			parseResendInboundWebhookEvent({
				type: "email.received",
				data: { to: ["ok@example.com"] },
			}),
		).toEqual({ kind: "invalidEmailReceivedEvent" });
	});
});
