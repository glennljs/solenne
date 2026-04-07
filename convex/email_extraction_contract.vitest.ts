import {
	buildExtractionPrompt,
	getExtractionResponseSchema,
} from "@solenne/email-extraction-core";
import { describe, expect, it } from "vitest";
import {
	buildExtractionText as buildEvalExtractionText,
	buildPrompt as buildEvalPrompt,
	getResponseSchema,
} from "../evals/email/prompt.mjs";
import { normalizeModelResponse } from "../evals/email/schema.mjs";
import {
	canonicalizeMessageForExtraction,
	EXTRACTION_PROMPT_VERSION,
	parseExtractionResponse,
} from "./lib/email_extraction";

describe("email extraction contract parity", () => {
	const sentAtIso = "2026-04-01T08:00:00+08:00";
	const receivedAtIso = "2026-04-01T08:05:00+08:00";
	const prodMessage = {
		subject: "Re: Pickup change",
		fromName: "Ms. Rao",
		fromAddress: "teacher@greenfield-primary.edu.sg",
		snippet:
			"Please note the pickup change: parents should come at the side gate at 4:15 PM instead of 4:30 PM.",
		normalizedText: [
			"Hi all,",
			"",
			"Please come to the side gate at 4:15 PM today.",
			"",
			"> On Tue, Apr 1, 2026 at 8:10 AM, School Office wrote:",
			"> The original pickup time was 4:30 PM at the main gate.",
			"",
			"Thanks,",
			"Ms. Rao",
		].join("\n"),
		sentAt: Date.parse(sentAtIso),
		receivedAt: Date.parse(receivedAtIso),
	};
	const evalMessage = {
		...prodMessage,
		sentAtIso,
		receivedAtIso,
	};

	it("keeps shared prompt version wired through Convex", () => {
		expect(EXTRACTION_PROMPT_VERSION).toBe("email-extraction-v6");
	});

	it("builds identical extraction text for prod and eval entrypoints", () => {
		expect(canonicalizeMessageForExtraction(prodMessage).extractionText).toBe(
			buildEvalExtractionText(evalMessage),
		);
	});

	it("builds identical prompt text for prod and eval entrypoints", () => {
		const extractionText =
			canonicalizeMessageForExtraction(prodMessage).extractionText;
		expect(buildExtractionPrompt(extractionText)).toBe(
			buildEvalPrompt(evalMessage),
		);
	});

	it("shares the exact response schema between prod and eval", () => {
		expect(getExtractionResponseSchema()).toEqual(getResponseSchema());
	});

	it("normalizes parsed candidates identically between prod and eval", () => {
		const payload = {
			candidates: [
				{
					actionability: "fyi",
					category: "invoice",
					title: "Pay trip fee",
					dueAtIso: "2026-04-03T15:59:00Z",
					requiresReview: false,
				},
			],
		};

		expect(parseExtractionResponse(payload)).toEqual(
			normalizeModelResponse(payload).candidates,
		);
	});
});
