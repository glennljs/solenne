import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
	EXTRACTION_PROMPT_VERSION,
	buildExtractionPrompt,
	buildExtractionText,
	dedupeCandidates,
	getExtractionResponseSchema,
	parseExtractionResponse,
} from "../index.js";

test("buildExtractionText keeps forwarded content and strips quoted replies", () => {
	const text = buildExtractionText({
		subject: "Fwd: Year 5 camp information",
		fromName: "Parent Coordinator",
		fromAddress: "coordinator@pta.example",
		snippet:
			"Forwarding the camp note: permission slip due Friday and the transport fee is due Wednesday.",
		normalizedText: [
			"Forwarded message",
			"",
			"Dear families,",
			"",
			"Year 5 camp will run from Thursday, April 18 to Friday, April 19 at Red Hill Camp.",
			"Please return the signed permission slip by Friday, April 12.",
			"",
			"> On Tue, Apr 1, 2026 at 8:10 AM, School Office wrote:",
			"> Older quoted thread content.",
			"",
			"Regards,",
			"Camp Committee",
		].join("\n"),
		sentAt: Date.parse("2026-04-01T08:00:00+08:00"),
		receivedAt: Date.parse("2026-04-01T08:05:00+08:00"),
	});

	assert.match(text, /Forwarded message/);
	assert.match(text, /Year 5 camp will run from Thursday, April 18 to Friday, April 19 at Red Hill Camp\./);
	assert.match(text, /Please return the signed permission slip by Friday, April 12\./);
	assert.doesNotMatch(text, /Older quoted thread content\./);
});

test("parseExtractionResponse normalizes aliases and dedupe keeps first fingerprint", () => {
	const parsed = parseExtractionResponse({
		candidates: [
			{
				actionability: "fyi",
				type: "invoice",
				title: "Pay trip fee",
				dueAtIso: "2026-04-03T15:59:00Z",
				requiresReview: false,
			},
			{
				actionability: "fyi",
				itemType: "payment",
				title: "Pay trip fee",
				dueAtIso: "2026-04-03T15:59:00Z",
				requiresReview: false,
			},
		],
	});
	const deduped = dedupeCandidates(parsed);

	assert.equal(parsed[0]?.itemType, "payment");
	assert.equal(parsed[0]?.actionability, "fyi");
	assert.equal(deduped.length, 1);
	assert.ok(deduped[0]?.sourceFingerprint);
});

test("prompt text changes require version review", () => {
	const prompt = buildExtractionPrompt(
		"Subject: Prompt probe\n\nReceived: 2026-04-01T00:05:00.000Z\n\nBody:\nProbe",
	);
	const promptHash = createHash("sha256").update(prompt).digest("hex");

	assert.equal(
		promptHash,
		"6c575d799fd095416e2099afd0d52011e818838a5bec7166a64f6c546d772085",
		"Prompt text changed. Review the prompt, update EXTRACTION_PROMPT_VERSION if needed, and refresh this hash snapshot intentionally.",
	);
});

test("prompt version changes require prompt snapshot review", () => {
	assert.equal(
		EXTRACTION_PROMPT_VERSION,
		"email-extraction-v6",
		"Prompt version changed. Update the prompt snapshot test only if the shared prompt text change was intentional.",
	);
});

test("response schema remains aligned with actionability and item type requirements", () => {
	const schema = getExtractionResponseSchema();
	const candidateSchema = schema.schema.properties.candidates.items;

	assert.ok(candidateSchema.required.includes("actionability"));
	assert.deepEqual(candidateSchema.properties.itemType.enum, [
		"task",
		"event",
		"deadline",
		"payment",
		"form",
		"pickup",
		"bring",
		"other",
	]);
});
