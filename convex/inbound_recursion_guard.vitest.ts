import { describe, expect, test } from "vitest";
import { isSolenneOriginatedInboundEmail } from "./lib/inbound_recursion_guard";

describe("isSolenneOriginatedInboundEmail", () => {
	test("blocks known and configured Solenne senders", () => {
		expect(
			isSolenneOriginatedInboundEmail({
				from: "Solenne <noreply@solenne.life>",
			}),
		).toBe(true);
		expect(
			isSolenneOriginatedInboundEmail({
				from: "Other <other@example.com>",
				headers: {
					"Return-Path": "<updates@solenne.life>",
				},
			}),
		).toBe(true);
		expect(
			isSolenneOriginatedInboundEmail({
				replyTo: "Team <team@custom.example>",
				env: {
					UPDATES_EMAIL_FROM: "Team <team@custom.example>",
				},
			}),
		).toBe(true);
	});

	test("allows ordinary household senders", () => {
		expect(
			isSolenneOriginatedInboundEmail({
				from: "School Office <office@school.example>",
				replyTo: "teacher@school.example",
				headers: {
					Sender: "office@school.example",
				},
			}),
		).toBe(false);
	});
});
