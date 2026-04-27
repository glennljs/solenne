import { describe, expect, test } from "vitest";
import { isSolenneOriginatedInboundEmail } from "./lib/inbound_recursion_guard";

describe("isSolenneOriginatedInboundEmail", () => {
	test("blocks solenne.life senders", () => {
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
				replyTo: "Glenn at Solenne <glenn+test@solenne.life>",
			}),
		).toBe(true);
	});

	test("allows ordinary household and configured external senders", () => {
		expect(
			isSolenneOriginatedInboundEmail({
				from: "School Office <office@school.example>",
				replyTo: "teacher@school.example",
				headers: {
					Sender: "office@school.example",
				},
			}),
		).toBe(false);
		expect(
			isSolenneOriginatedInboundEmail({
				replyTo: "Team <team@custom.example>",
			}),
		).toBe(false);
	});
});
