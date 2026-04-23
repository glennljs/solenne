import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
	EXTRACTION_PROMPT_VERSION,
	buildExtractionPrompt,
	buildExtractionText,
	dedupeCandidates,
	getExtractionResponseSchema,
	mergeDependentPrepCandidates,
	parseExtractionResponse,
	resolveCandidateTiming,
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
	assert.equal(parsed[0]?.dueText, "2026-04-03T15:59:00Z");
	assert.equal(deduped.length, 1);
	assert.ok(deduped[0]?.sourceFingerprint);
});

test("resolveCandidateTiming anchors grounded text spans deterministically", () => {
	const resolved = resolveCandidateTiming({
		itemType: "pickup",
		startText: "tomorrow after 3:00 PM",
		sentAt: Date.parse("2026-04-01T08:00:00+08:00"),
		receivedAt: Date.parse("2026-04-01T08:05:00+08:00"),
		timezone: "UTC+08:00",
	});

	assert.equal(resolved.startAt, Date.parse("2026-04-02T15:00:00+08:00"));
	assert.equal(resolved.requiresReviewOverride, undefined);
});

test("resolveCandidateTiming keeps date-only due text as an all-day date", () => {
	const resolved = resolveCandidateTiming({
		itemType: "form",
		dueText: "Friday, April 10",
		sentAt: Date.parse("2026-04-01T08:00:00+08:00"),
		receivedAt: Date.parse("2026-04-01T08:05:00+08:00"),
		timezone: "UTC+08:00",
	});

	assert.equal(resolved.dueAt, Date.parse("2026-04-10T00:00:00+08:00"));
	assert.equal(resolved.allDay, true);
	assert.equal(resolved.requiresReviewOverride, undefined);
});

test("resolveCandidateTiming preserves explicit due times", () => {
	const resolved = resolveCandidateTiming({
		itemType: "payment",
		dueText: "Friday, April 10 at 3:30 PM",
		sentAt: Date.parse("2026-04-01T08:00:00+08:00"),
		receivedAt: Date.parse("2026-04-01T08:05:00+08:00"),
		timezone: "UTC+08:00",
	});

	assert.equal(resolved.dueAt, Date.parse("2026-04-10T15:30:00+08:00"));
	assert.equal(resolved.allDay, false);
	assert.equal(resolved.requiresReviewOverride, undefined);
});

test("mergeDependentPrepCandidates folds dependent bring details into one event", () => {
	const merged = mergeDependentPrepCandidates([
		{
			actionability: "action",
			itemType: "event",
			title: "Tennis practice",
			summary: "Practice on 9 April at 4:00 PM",
			startAt: Date.parse("2026-04-09T16:00:00+08:00"),
			requiresReview: false,
			confidenceScore: 0.93,
			evidenceText: "tennis practice scheduled on 9th April at 4pm",
		},
		{
			actionability: "action",
			itemType: "bring",
			title: "Bring sufficient water and wear sports attire",
			summary: "Needed items for practice",
			requiresReview: true,
			confidenceScore: 0.89,
			evidenceText: "bring sufficient water and to come in sports attire",
		},
		{
			actionability: "action",
			itemType: "pickup",
			title: "Pick up from side gate",
			startAt: Date.parse("2026-04-09T17:30:00+08:00"),
			location: "side gate",
			requiresReview: false,
		},
	]);

	assert.equal(merged.length, 2);
	assert.equal(merged[0]?.itemType, "event");
	assert.equal(
		merged[0]?.summary,
		"Practice on 9 April at 4:00 PM. Bring sufficient water and wear sports attire.",
	);
	assert.equal(merged[0]?.requiresReview, true);
	assert.equal(merged[0]?.confidenceScore, 0.93);
	assert.equal(merged[0]?.evidenceText, "tennis practice scheduled on 9th April at 4pm");
	assert.equal(merged[1]?.itemType, "pickup");
});

test("mergeDependentPrepCandidates leaves standalone or ambiguous bring items flat", () => {
	const standalone = mergeDependentPrepCandidates([
		{
			actionability: "action",
			itemType: "bring",
			title: "Bring swimwear, towel, and goggles",
			requiresReview: false,
		},
	]);
	const timed = mergeDependentPrepCandidates([
		{
			actionability: "action",
			itemType: "event",
			title: "Swim meet",
			startAt: Date.parse("2026-04-11T09:00:00+08:00"),
			requiresReview: false,
		},
		{
			actionability: "action",
			itemType: "bring",
			title: "Bring team bag to the west pool",
			location: "west pool",
			requiresReview: false,
		},
	]);
	const multiEvent = mergeDependentPrepCandidates([
		{
			actionability: "action",
			itemType: "event",
			title: "Morning rehearsal",
			startAt: Date.parse("2026-04-11T09:00:00+08:00"),
			requiresReview: false,
		},
		{
			actionability: "action",
			itemType: "event",
			title: "Evening performance",
			startAt: Date.parse("2026-04-11T18:00:00+08:00"),
			requiresReview: false,
		},
		{
			actionability: "action",
			itemType: "bring",
			title: "Bring costume bag",
			requiresReview: false,
		},
	]);

	assert.equal(standalone.length, 1);
	assert.equal(standalone[0]?.itemType, "bring");
	assert.equal(timed.length, 2);
	assert.equal(timed[1]?.itemType, "bring");
	assert.equal(multiEvent.length, 3);
	assert.equal(multiEvent[2]?.itemType, "bring");
});

test("prompt text changes require version review", () => {
	const prompt = buildExtractionPrompt(
		"Subject: Prompt probe\n\nReceived: 2026-04-01T00:05:00.000Z\n\nBody:\nProbe",
	);
	const promptHash = createHash("sha256").update(prompt).digest("hex");

	assert.equal(
		promptHash,
		"436647d99027edb415f52c9905bce24a9ec82e38028c299883c437aa0fc1a41f",
		"Prompt text changed. Review the prompt, update EXTRACTION_PROMPT_VERSION if needed, and refresh this hash snapshot intentionally.",
	);
});

test("prompt version changes require prompt snapshot review", () => {
		assert.equal(
			EXTRACTION_PROMPT_VERSION,
			"email-extraction-v8",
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
