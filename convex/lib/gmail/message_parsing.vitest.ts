import { describe, expect, it, vi } from "vitest";
import { parseMessage } from "./message_parsing";
import type { GmailMessage } from "./types";

const encodeBase64Url = (value: string) =>
	Buffer.from(value, "utf8")
		.toString("base64")
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/g, "");

describe("parseMessage", () => {
	it("normalizes headers, body content, and attachment metadata", () => {
		const message: GmailMessage = {
			id: "msg-1",
			threadId: "thread-1",
			snippet: "Bring the signed form",
			internalDate: String(Date.parse("2026-04-08T09:30:00+08:00")),
			payload: {
				headers: [
					{ name: "Subject", value: "Field Trip Reminder" },
					{ name: "From", value: '"School Office" <Office@Example.edu>' },
					{ name: "Reply-To", value: "reply@example.edu" },
					{ name: "To", value: "parent1@example.com, parent2@example.com" },
					{ name: "Cc", value: "teacher@example.com" },
					{
						name: "Date",
						value: "Wed, 08 Apr 2026 09:00:00 +0800",
					},
				],
				parts: [
					{
						mimeType: "text/plain",
						body: { data: encodeBase64Url("Bring the signed form.") },
					},
					{
						mimeType: "text/html",
						body: { data: encodeBase64Url("<p>Bring the signed form.</p>") },
					},
					{
						filename: "permission-slip.pdf",
						body: { attachmentId: "att-1" },
					},
				],
			},
		};

		expect(parseMessage(message)).toEqual({
			subject: "Field Trip Reminder",
			fromName: "School Office",
			fromAddress: "office@example.edu",
			replyToAddress: "reply@example.edu",
			toAddresses: ["parent1@example.com", "parent2@example.com"],
			ccAddresses: ["teacher@example.com"],
			externalMessageId: "msg-1",
			externalThreadId: "thread-1",
			snippet: "Bring the signed form",
			normalizedText: "Bring the signed form.",
			normalizedHtml: "<p>Bring the signed form.</p>",
			contentTruncated: false,
			hasAttachments: true,
			attachmentCount: 1,
			sentAt: Date.parse("2026-04-08T09:00:00+08:00"),
			sentAtOffsetMinutes: 480,
			receivedAt: Date.parse("2026-04-08T09:30:00+08:00"),
		});
	});

	it("falls back to Date.now when Gmail omits internalDate", () => {
		const now = Date.parse("2026-04-08T10:00:00Z");
		vi.useFakeTimers();
		vi.setSystemTime(now);

		const message: GmailMessage = {
			id: "msg-2",
			payload: {
				headers: [{ name: "Date", value: "Wed, 08 Apr 2026 10:00:00 GMT" }],
			},
		};

		expect(parseMessage(message).receivedAt).toBe(now);
		expect(parseMessage(message).sentAtOffsetMinutes).toBe(0);

		vi.useRealTimers();
	});

	it("marks oversized bodies as truncated", () => {
		const longText = "x".repeat(100_005);
		const message: GmailMessage = {
			id: "msg-3",
			payload: {
				parts: [
					{
						mimeType: "text/plain",
						body: { data: encodeBase64Url(longText) },
					},
				],
			},
		};

		const parsed = parseMessage(message);

		expect(parsed.normalizedText).toHaveLength(100_000);
		expect(parsed.contentTruncated).toBe(true);
		expect(parsed.hasAttachments).toBe(false);
	});
});
