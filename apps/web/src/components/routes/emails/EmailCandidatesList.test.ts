import type { Id } from "@convex/_generated/dataModel";
import { fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, test, vi } from "vitest";
import {
	EmailCandidatesList,
	getNoExtractionReasonLabel,
} from "./EmailCandidatesList";
import type { EmailReprocessControlsState } from "./emailReprocess";

const idleReprocess: EmailReprocessControlsState = {
	available: true,
	disabled: false,
	isReprocessing: false,
	banner: null,
	newCandidateIds: new Set(),
	openSheet: vi.fn(),
};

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
				candidates: [promotedCandidate],
				extractionRun: null,
				isExtractionProcessing: false,
				isWithheld: false,
				reprocess: idleReprocess,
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

	const pendingCandidate = {
		_id: "candidate2" as Id<"extractionCandidates">,
		status: "pendingReview",
		itemType: "task",
		actionability: "action",
		title: "Return the library book",
		summary: "Due back at the branch",
		confidenceScore: 0.8,
		requiresReview: false,
		updatedAt: 1,
		promotedItemId: null,
		message: {
			_id: "message1" as Id<"messages">,
			receivedAt: 1,
		},
	} as Parameters<typeof EmailCandidatesList>[0]["candidates"][number];

	const baseProps = {
		candidates: [pendingCandidate],
		extractionRun: null,
		isExtractionProcessing: false,
		isWithheld: false,
		reprocess: idleReprocess,
		inflightCandidateId: null,
		onReviewCandidate: vi.fn(),
		onOpenPromotedItem: vi.fn(),
		onApproveCandidate: vi.fn(),
		onDismissCandidate: vi.fn(),
	};

	test("zero-result state offers the reprocess action instead of the old feedback form", () => {
		const openSheet = vi.fn();
		render(
			createElement(EmailCandidatesList, {
				...baseProps,
				candidates: [],
				reprocess: { ...idleReprocess, openSheet },
			}),
		);

		expect(screen.queryByText(/Should we have found something/)).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: /Reprocess email/ }));
		expect(openSheet).toHaveBeenCalledTimes(1);
	});

	test("hides the reprocess action for ineligible messages", () => {
		render(
			createElement(EmailCandidatesList, {
				...baseProps,
				candidates: [],
				reprocess: { ...idleReprocess, available: false },
			}),
		);

		expect(
			screen.queryByRole("button", { name: /Reprocess email/ }),
		).toBeNull();
	});

	test("disables the reprocess action while an extraction run is active", () => {
		render(
			createElement(EmailCandidatesList, {
				...baseProps,
				reprocess: { ...idleReprocess, disabled: true },
			}),
		);

		expect(
			screen.getByRole("button", { name: /Reprocess email/ }),
		).toBeDisabled();
	});

	test("keeps existing candidates visible with an inline progress state while reprocessing", () => {
		render(
			createElement(EmailCandidatesList, {
				...baseProps,
				reprocess: { ...idleReprocess, disabled: true, isReprocessing: true },
			}),
		);

		expect(screen.getByText("Return the library book")).toBeDefined();
		expect(screen.getByText(/Reprocessing email/)).toBeDefined();
	});

	test("places the reprocess action in the heading row when candidates exist", () => {
		render(createElement(EmailCandidatesList, baseProps));

		expect(screen.getByText("Extracted items")).toBeDefined();
		expect(
			screen.getByRole("button", { name: /Reprocess email/ }),
		).toBeDefined();
	});

	test("shows a New badge only on candidates from the latest reprocess", () => {
		render(
			createElement(EmailCandidatesList, {
				...baseProps,
				reprocess: {
					...idleReprocess,
					newCandidateIds: new Set([pendingCandidate._id]),
				},
			}),
		);

		expect(screen.getByText("New")).toBeDefined();
	});

	test("shows the result banner alongside candidates", () => {
		render(
			createElement(EmailCandidatesList, {
				...baseProps,
				reprocess: {
					...idleReprocess,
					banner: { kind: "success", message: "Found 2 new items." },
				},
			}),
		);

		expect(screen.getByRole("status")).toHaveTextContent("Found 2 new items.");
	});
});
