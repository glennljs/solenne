import test from "node:test";
import assert from "node:assert/strict";
import { buildEmail } from "../cases/helpers.mjs";
import { normalizeCandidate, normalizeModelResponse } from "../schema.mjs";

test("normalizeCandidate defaults missing actionability to action", () => {
	const candidate = normalizeCandidate({
		itemType: "event",
		title: "Neighborhood spring fair",
	});

	assert.equal(candidate.actionability, "action");
});

test("normalizeModelResponse preserves explicit fyi actionability", () => {
	const response = normalizeModelResponse({
		candidates: [
			{
				actionability: "fyi",
				itemType: "event",
				title: "Neighborhood spring fair",
			},
		],
	}, buildEmail({}));

	assert.equal(response.candidates[0]?.actionability, "fyi");
});

test("normalizeModelResponse resolves grounded timing text spans", () => {
	const response = normalizeModelResponse(
		{
			candidates: [
				{
					itemType: "payment",
					title: "Pay trip fee",
					dueText: "Friday",
					requiresReview: false,
				},
			],
		},
		buildEmail({}),
	);

	assert.equal(
		new Date(response.candidates[0]?.dueAt ?? 0).toISOString(),
		"2026-04-02T16:00:00.000Z",
	);
	assert.equal(response.candidates[0]?.allDay, true);
});

test("normalizeModelResponse merges dependent prep details into the event", () => {
	const response = normalizeModelResponse({
		candidates: [
			{
				actionability: "action",
				itemType: "event",
				title: "Tennis practice",
				summary: "Practice on 9 April at 4:00 PM",
				startAtIso: "2026-04-09T08:00:00.000Z",
				requiresReview: false,
			},
			{
				actionability: "action",
				itemType: "bring",
				title: "Bring sufficient water and wear sports attire",
				requiresReview: false,
			},
		],
	});

	assert.equal(response.candidates.length, 1);
	assert.equal(response.candidates[0]?.itemType, "event");
	assert.equal(
		response.candidates[0]?.summary,
		"Practice on 9 April at 4:00 PM. Bring sufficient water and wear sports attire.",
	);
});
