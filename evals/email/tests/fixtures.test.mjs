import test from "node:test";
import assert from "node:assert/strict";
import { getEvalCases, selectEvalCases } from "../cases/index.mjs";
import { validateEvalCase } from "../schema.mjs";

test("fixture corpus stays within the planned size band", () => {
	const cases = getEvalCases();
	assert.ok(cases.length >= 60, `expected at least 60 cases, got ${cases.length}`);
	assert.ok(cases.length <= 80, `expected at most 80 cases, got ${cases.length}`);
});

test("fixture corpus validates case shape and required coverage tags", () => {
	const cases = getEvalCases();
	const requiredTags = new Set([
		"relevant:none",
		"relevant:some",
		"relevant:many",
		"spam",
		"marketing",
		"ambiguous",
		"bad-english",
		"html",
		"reply-chain",
		"forwarded",
		"event",
		"deadline",
		"payment",
		"form",
		"pickup",
		"bring",
	]);

	for (const testCase of cases) {
		validateEvalCase(testCase);
		for (const tag of testCase.tags) {
			requiredTags.delete(tag);
		}
	}

	assert.deepEqual([...requiredTags], []);
});

test("smoke preset selects two cases from each category", () => {
	const cases = getEvalCases();
	const selection = selectEvalCases(cases, {
		preset: "smoke",
		casesPerCategory: 2,
	});

	assert.equal(selection.cases.length, 16);

	const counts = new Map();
	for (const testCase of selection.cases) {
		counts.set(testCase.category, (counts.get(testCase.category) ?? 0) + 1);
	}

	assert.deepEqual(
		Object.fromEntries([...counts.entries()].sort(([left], [right]) => left.localeCompare(right))),
		{
			ambiguous: 2,
			"bad-english": 2,
			"edge-cases": 2,
			"format-noise": 2,
			"kid-tagging": 2,
			"multi-item": 2,
			"no-relevant-content": 2,
			"single-clear-item": 2,
		},
	);
});

test("maxCases shuffles deterministically before slicing", () => {
	const cases = getEvalCases();
	const first = selectEvalCases(cases, {
		maxCases: 5,
		randomSeed: "seed-a",
	});
	const second = selectEvalCases(cases, {
		maxCases: 5,
		randomSeed: "seed-a",
	});
	const third = selectEvalCases(cases, {
		maxCases: 5,
		randomSeed: "seed-b",
	});

	assert.equal(first.cases.length, 5);
	assert.deepEqual(
		first.cases.map((testCase) => testCase.id),
		second.cases.map((testCase) => testCase.id),
	);
	assert.notDeepEqual(
		first.cases.map((testCase) => testCase.id),
		third.cases.map((testCase) => testCase.id),
	);
});
