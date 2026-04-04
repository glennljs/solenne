import test from "node:test";
import assert from "node:assert/strict";
import { buildCandidate, buildCase, buildEmail } from "../cases/helpers.mjs";
import {
	aggregateResults,
	scoreCase,
	scoreCaseWithSemanticJudge,
} from "../scoring/index.mjs";

test("scoring ignores candidate order and supports title aliases", () => {
	const testCase = buildCase({
		id: "score-order-alias",
		description: "Order-insensitive alias matching",
		tags: ["relevant:many", "event", "form"],
		email: buildEmail({
			subject: "Trip reminder",
			snippet: "Trip plus permission slip",
			normalizedText: "Trip on April 16. Permission slip due April 12.",
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "event",
				title: "Year 4 science field trip",
				titleAliases: ["Science field trip"],
				startAtIso: "2026-04-16T09:00:00+08:00",
			}),
			buildCandidate({
				itemType: "form",
				title: "Return signed permission slip",
				dueAtIso: "2026-04-12T23:59:00+08:00",
			}),
		],
	});

	const score = scoreCase(testCase, {
		candidates: [
			{
				itemType: "form",
				title: "Return signed permission slip",
				dueAtIso: "2026-04-12T15:59:00Z",
				requiresReview: false,
			},
			{
				itemType: "event",
				title: "Science field trip",
				startAtIso: "2026-04-16T01:00:00Z",
				requiresReview: false,
			},
		],
	});

	assert.equal(score.falseNegative, 0);
	assert.equal(score.falsePositive, 0);
	assert.equal(score.fieldMismatchCount, 0);
	assert.equal(score.exactMatch, true);
});

test("scoring counts missing and extra candidates separately", () => {
	const testCase = buildCase({
		id: "score-missing-extra",
		description: "Missing and extra candidate accounting",
		tags: ["relevant:some", "deadline"],
		email: buildEmail({
			subject: "Library reminder",
			snippet: "Book due Friday",
			normalizedText: "Please return the library book by Friday.",
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "deadline",
				title: "Return library book",
				dueAtIso: "2026-04-03T23:59:00+08:00",
			}),
		],
	});

	const score = scoreCase(testCase, {
		candidates: [
			{
				itemType: "deadline",
				title: "Wrong title",
				dueAtIso: "2026-04-03T23:59:00+08:00",
			},
			{
				itemType: "other",
				title: "Bring a pencil",
			},
		],
	});

	assert.equal(score.truePositive, 0);
	assert.equal(score.falseNegative, 1);
	assert.equal(score.falsePositive, 2);
});

test("aggregate metrics compute precision recall and negative-email false positives", () => {
	const caseA = buildCase({
		id: "aggregate-a",
		description: "Negative email",
		tags: ["relevant:none", "marketing"],
		email: buildEmail({
			subject: "Weekend sale",
			snippet: "20% off",
			normalizedText: "Shop the weekend sale now.",
		}),
		expectedCandidates: [],
	});

	const caseB = buildCase({
		id: "aggregate-b",
		description: "Positive email",
		tags: ["relevant:some", "payment"],
		email: buildEmail({
			subject: "Fee due",
			snippet: "Activity fee due Friday",
			normalizedText: "The fee is due Friday.",
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "payment",
				title: "Pay activity fee",
				dueAtIso: "2026-04-03T23:59:00+08:00",
			}),
		],
	});

	const aggregate = aggregateResults([
		scoreCase(caseA, { candidates: [{ itemType: "other", title: "False alarm" }] }),
		scoreCase(caseB, {
			candidates: [
				{
					itemType: "payment",
					title: "Pay activity fee",
					dueAtIso: "2026-04-03T15:59:00Z",
				},
			],
		}),
	]);

	assert.equal(aggregate.metrics.precision, 0.5);
	assert.equal(aggregate.metrics.recall, 1);
	assert.equal(aggregate.metrics.falsePositiveRateOnNegativeEmails, 1);
});

test("semantic judge can rescue near-equivalent unmatched pairs", async () => {
	const testCase = buildCase({
		id: "semantic-rescue",
		description: "Near-equivalent paraphrase pair",
		tags: ["relevant:some", "form"],
		email: buildEmail({
			subject: "Permission slip",
			snippet: "Please sign and return it",
			normalizedText: "Please sign and return the permission slip by Friday.",
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "form",
				title: "Return signed permission slip",
				dueAtIso: "2026-04-03T23:59:00+08:00",
			}),
		],
	});

	const judge = {
		provider: "mock",
		model: "mock-judge",
		promptVersion: "semantic-judge-v1",
		cache: {
			get() {
				return { key: "pair", value: null };
			},
			setByKey() {},
		},
		async compareCandidates() {
			return {
				equivalent: true,
				dangerousMismatch: false,
				rationale: "Same form obligation with minor paraphrase",
			};
		},
	};

	const scored = await scoreCaseWithSemanticJudge(
		testCase,
		{
			candidates: [
				{
					itemType: "form",
					title: "Return permission slip",
					dueAtIso: "2026-04-03T15:59:00Z",
				},
			],
		},
		judge,
	);

	assert.equal(scored.strict.truePositive, 0);
	assert.equal(scored.strict.falseNegative, 1);
	assert.equal(scored.strict.falsePositive, 1);
	assert.equal(scored.semantic.truePositive, 1);
	assert.equal(scored.semantic.falseNegative, 0);
	assert.equal(scored.semantic.falsePositive, 0);
	assert.equal(scored.semantic.semanticRescueCount, 1);
});
