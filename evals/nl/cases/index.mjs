import { ITEM_TYPES } from "@solenne/email-extraction-core/shared";

function normalizeInline(value) {
	if (typeof value !== "string") return null;
	const collapsed = value.replace(/\s+/g, " ").trim();
	return collapsed.length > 0 ? collapsed : null;
}

function normalizeTimestamp(value) {
	if (value === null || value === undefined || value === "") return null;
	const parsed = Date.parse(value);
	if (!Number.isFinite(parsed)) return null;
	return new Date(parsed).toISOString();
}

function validateExpectedDraft(testCase, draft, index) {
	if (!ITEM_TYPES.includes(draft.type)) {
		throw new Error(
			`Case "${testCase.id}" expected draft ${index} has invalid type "${draft.type}"`,
		);
	}
	if (!normalizeInline(draft.title)) {
		throw new Error(
			`Case "${testCase.id}" expected draft ${index} title is required`,
		);
	}
	for (const field of ["dueAtIso", "startAtIso", "endAtIso"]) {
		if (draft[field] !== undefined && draft[field] !== null) {
			if (!normalizeTimestamp(draft[field])) {
				throw new Error(
					`Case "${testCase.id}" expected draft ${index} ${field} must be ISO-8601`,
				);
			}
		}
	}
}

function validateCase(testCase) {
	if (!normalizeInline(testCase.id)) {
		throw new Error("NL eval case id is required");
	}
	if (!normalizeInline(testCase.utterance)) {
		throw new Error(`Case "${testCase.id}" utterance is required`);
	}
	if (!Array.isArray(testCase.expectedDrafts)) {
		throw new Error(`Case "${testCase.id}" expectedDrafts must be an array`);
	}
	testCase.expectedDrafts.forEach((draft, index) =>
		validateExpectedDraft(testCase, draft, index),
	);
}

const CASES = Object.freeze([
	{
		id: "two-drafts-fees-dentist",
		description: "Splits two household tasks from one sentence.",
		utterance: "pay school fees 2026-06-05 and book dentist 2026-06-10",
		context: {
			nowIso: "2026-06-03T08:00:00+08:00",
			timezone: "Asia/Singapore",
			dateFormatPreference: "day_month",
		},
		expectedDrafts: [
			{
				type: "payment",
				title: "Pay school fees",
				dueAtIso: "2026-06-04T16:00:00.000Z",
			},
			{
				type: "task",
				title: "Book dentist appointment",
				dueAtIso: "2026-06-09T16:00:00.000Z",
			},
		],
	},
	{
		id: "event-with-prep",
		description: "Keeps dependent prep details inside the parent event.",
		utterance: "soccer at east field 2026-06-06 08:15, bring blue jersey",
		context: {
			nowIso: "2026-06-03T08:00:00+08:00",
			timezone: "Asia/Singapore",
			dateFormatPreference: "day_month",
		},
		expectedDrafts: [
			{
				type: "event",
				title: "Soccer at east field",
				startAtIso: "2026-06-06T00:15:00.000Z",
			},
		],
	},
	{
		id: "tennis-reminder-prep",
		description:
			"Folds a reminder to bring items into the parent practice event.",
		utterance:
			"create tennis practice this friday afternoon at 5pm at Sports Hub. reminder to bring racket and water",
		context: {
			nowIso: "2026-06-03T08:00:00+08:00",
			timezone: "Asia/Singapore",
			dateFormatPreference: "day_month",
		},
		expectedDrafts: [
			{
				type: "event",
				title: "Tennis practice",
				startAtIso: "2026-06-05T09:00:00.000Z",
			},
		],
	},
	{
		id: "clarification-needed",
		description: "Unclear instructions should ask for clarification.",
		utterance: "add that thing for next time",
		context: {
			nowIso: "2026-06-03T08:00:00+08:00",
			timezone: "Asia/Singapore",
			dateFormatPreference: "day_month",
		},
		expectedDrafts: [],
		expectedClarification: true,
	},
]);

export function getNlEvalCases() {
	for (const testCase of CASES) {
		validateCase(testCase);
	}
	return [...CASES];
}
