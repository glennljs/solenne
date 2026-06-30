import type { Id } from "@convex/_generated/dataModel";
import { fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, test, vi } from "vitest";
import {
	EmailCandidatesList,
	getNoExtractionReasonLabel,
} from "./EmailCandidatesList";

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

describe("EmailCandidatesList", () => {
	test("opens the promoted item when an added extraction row is clicked", () => {
		const onOpenPromotedItem = vi.fn();
		const promotedCandidate = {
			_id: "candidate1" as Id<"extractionCandidates">,
			status: "promoted",
			itemType: "event",
			actionability: "action",
			title: "School concert",
			summary: "Main auditorium",
			confidenceScore: 0.92,
			requiresReview: false,
			updatedAt: 1,
			promotedItemId: "item1" as Id<"items">,
			message: {
				_id: "message1" as Id<"messages">,
				receivedAt: 1,
			},
		} as Parameters<typeof EmailCandidatesList>[0]["candidates"][number];

		render(
			createElement(EmailCandidatesList, {
				messageId: "message1" as Id<"messages">,
				candidates: [promotedCandidate],
				extractionRun: null,
				isExtractionProcessing: false,
				isWithheld: false,
				missedExtractionFeedbackSubmitted: false,
				inflightCandidateId: null,
				onReviewCandidate: vi.fn(),
				onOpenPromotedItem,
				onApproveCandidate: vi.fn(),
				onDismissCandidate: vi.fn(),
			}),
		);

		fireEvent.click(screen.getByRole("button", { name: /School concert/ }));

		expect(onOpenPromotedItem).toHaveBeenCalledWith("item1");
	});
});
