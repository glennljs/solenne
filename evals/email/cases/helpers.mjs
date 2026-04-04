import { validateEvalCase } from "../schema.mjs";

export function lines(...parts) {
	return parts.join("\n");
}

export function buildEmail(overrides) {
	return {
		subject: null,
		fromName: null,
		fromAddress: null,
		snippet: null,
		normalizedText: null,
		normalizedHtml: null,
		sentAtIso: "2026-04-01T08:00:00+08:00",
		receivedAtIso: "2026-04-01T08:05:00+08:00",
		...overrides,
	};
}

export function buildCandidate(overrides) {
	return {
		actionability: "action",
		itemType: "other",
		title: "Placeholder candidate",
		titleAliases: [],
		summary: null,
		location: null,
		dueAtIso: null,
		startAtIso: null,
		endAtIso: null,
		allDay: null,
		confidenceScore: null,
		requiresReview: false,
		evidenceText: null,
		...overrides,
	};
}

export function buildCase(overrides) {
	const testCase = {
		id: "placeholder-case",
		description: "Placeholder description",
		tags: ["relevant:none"],
		email: buildEmail({}),
		expectedCandidates: [],
		notes: null,
		...overrides,
	};
	validateEvalCase(testCase);
	return testCase;
}
