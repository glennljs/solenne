import { describe, expect, test } from "vitest";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { getCandidateDate } from "./inboxDisplay";

const makeCandidate = (
	overrides: Partial<CandidateReviewItemData>,
): CandidateReviewItemData =>
	({
		_id: "candidate1",
		updatedAt: 1,
		actionability: "action",
		itemType: "form",
		title: "Return signed permission slip",
		requiresReview: false,
		message: null,
		...overrides,
	}) as CandidateReviewItemData;

describe("getCandidateDate", () => {
	test("formats all-day due candidates with their date", () => {
		const dueAt = new Date(2026, 3, 10).getTime();

		expect(getCandidateDate(makeCandidate({ dueAt, allDay: true }))).toBe(
			"Due Fri, Apr 10",
		);
	});

	test("preserves explicit due times", () => {
		const dueAt = new Date(2026, 3, 10, 15, 30).getTime();

		expect(getCandidateDate(makeCandidate({ dueAt, allDay: false }))).toBe(
			"Due Fri, Apr 10, 3:30 PM",
		);
	});
});
