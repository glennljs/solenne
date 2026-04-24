import { describe, expect, test } from "vitest";
import { getNoExtractionReasonLabel } from "./EmailCandidatesList";

describe("getNoExtractionReasonLabel", () => {
	test("maps known no-extraction reasons to short labels", () => {
		expect(getNoExtractionReasonLabel("no_relevance_found")).toBe(
			"Email did not look relevant to household planning.",
		);
		expect(getNoExtractionReasonLabel("no_actionable_items_found")).toBe(
			"No actionable household items found.",
		);
		expect(getNoExtractionReasonLabel("insufficient_content")).toBe(
			"Not enough email content to extract items.",
		);
		expect(getNoExtractionReasonLabel("unclear_or_ambiguous")).toBe(
			"No clear household items found.",
		);
	});

	test("falls back for generic or legacy missing reasons", () => {
		expect(getNoExtractionReasonLabel("no_candidates_found")).toBe(
			"No extractable items found.",
		);
		expect(getNoExtractionReasonLabel("other")).toBe(
			"No extractable items found.",
		);
		expect(getNoExtractionReasonLabel(undefined)).toBe(
			"No extractable items found.",
		);
	});
});
