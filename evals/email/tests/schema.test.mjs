import test from "node:test";
import assert from "node:assert/strict";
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
	});

	assert.equal(response.candidates[0]?.actionability, "fyi");
});
