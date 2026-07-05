import { normalizeCandidate, normalizeInline } from "../schema.mjs";

function valuesEqual(a, b) {
	return a === b;
}

function tokenize(value) {
	return new Set(
		String(value ?? "")
			.toLowerCase()
			.split(/[^a-z0-9]+/i)
			.map((token) => token.trim())
			.filter(Boolean),
	);
}

function getTokenOverlapScore(left, right) {
	const leftTokens = tokenize(left);
	const rightTokens = tokenize(right);
	if (leftTokens.size === 0 || rightTokens.size === 0) return 0;

	let overlap = 0;
	for (const token of leftTokens) {
		if (rightTokens.has(token)) overlap += 1;
	}
	return overlap;
}

function titlesMatch(expected, predicted) {
	const candidates = [expected.title, ...(expected.titleAliases ?? [])]
		.map((value) => normalizeInline(value))
		.filter(Boolean);
	return candidates.includes(predicted.title);
}

function fieldMismatch(expected, predicted, field) {
	if (field === "evidenceText") {
		if (!expected.evidenceText) return false;
		return !valuesEqual(expected.evidenceText, predicted.evidenceText);
	}

	if (field === "summary") {
		if (!expected.summary) return false;
		return !valuesEqual(expected.summary, predicted.summary);
	}

	if (field === "location") {
		return !valuesEqual(expected.location, predicted.location);
	}

	return !valuesEqual(expected[field], predicted[field]);
}

function getFieldMismatchList(expected, predicted) {
	const fields = [
		"actionability",
		"summary",
		"location",
		"dueAtIso",
		"startAtIso",
		"endAtIso",
		"allDay",
		"requiresReview",
		"evidenceText",
		"kidName",
	];
	return fields.filter((field) => fieldMismatch(expected, predicted, field));
}

function getSimilarityScore(expected, predicted) {
	let score = 0;
	for (const field of [
		"actionability",
		"summary",
		"location",
		"dueAtIso",
		"startAtIso",
		"endAtIso",
		"allDay",
		"requiresReview",
		"kidName",
	]) {
		if (!fieldMismatch(expected, predicted, field)) score += 1;
	}
	return score;
}

function matchCandidates(expectedCandidates, predictedCandidates) {
	const unmatchedPredicted = new Set(predictedCandidates.map((_, index) => index));
	const matched = [];
	const missing = [];

	for (const expected of expectedCandidates) {
		const compatible = Array.from(unmatchedPredicted)
			.map((index) => ({ index, candidate: predictedCandidates[index] }))
			.filter(
				({ candidate }) =>
					candidate.itemType === expected.itemType && titlesMatch(expected, candidate),
			)
			.sort(
				(left, right) =>
					getSimilarityScore(expected, right.candidate) -
					getSimilarityScore(expected, left.candidate),
			);

		const winner = compatible[0];
		if (!winner) {
			missing.push(expected);
			continue;
		}

		unmatchedPredicted.delete(winner.index);
		matched.push({
			expected,
			predicted: winner.candidate,
			fieldMismatches: getFieldMismatchList(expected, winner.candidate),
		});
	}

	return {
		matched,
		missing,
		extra: Array.from(unmatchedPredicted).map((index) => predictedCandidates[index]),
	};
}

function buildCaseScore({
	testCase,
	expectedCandidates,
	predictedCandidates,
	matched,
	missing,
	extra,
	semanticRescues = [],
	semanticJudgments = [],
}) {
	const fieldMismatches = matched.flatMap((match) =>
		match.fieldMismatches.map((field) => ({
			title: match.expected.title,
			field,
			expected: match.expected[field] ?? null,
			predicted: match.predicted[field] ?? null,
			semanticRescue: match.semanticRescue === true,
		})),
	);
	const requiresReviewChecks = matched.filter(
		(match) =>
			typeof match.expected.requiresReview === "boolean" &&
			typeof match.predicted.requiresReview === "boolean",
	);
	const requiresReviewMatches = requiresReviewChecks.filter(
		(match) => match.expected.requiresReview === match.predicted.requiresReview,
	).length;

	const expectedCount = expectedCandidates.length;
	const predictedCount = predictedCandidates.length;
	const truePositive = matched.length;
	const falseNegative = missing.length;
	const falsePositive = extra.length;

	return {
		caseId: testCase.id,
		description: testCase.description,
		category: testCase.category,
		tags: testCase.tags,
		expectedCount,
		predictedCount,
		truePositive,
		falseNegative,
		falsePositive,
		fieldMismatchCount: fieldMismatches.length,
		exactMatch:
			falseNegative === 0 &&
			falsePositive === 0 &&
			fieldMismatches.length === 0,
		requiresReviewChecks: requiresReviewChecks.length,
		requiresReviewMatches,
		missing,
		extra,
		fieldMismatches,
		matched,
		semanticRescueCount: semanticRescues.length,
		semanticRescues,
		semanticJudgments,
	};
}

export function scoreCase(testCase, rawPrediction) {
	const expectedCandidates = testCase.expectedCandidates.map((candidate) =>
		normalizeCandidate(candidate),
	);
	const predictedCandidates = (rawPrediction?.candidates ?? []).map((candidate) =>
		normalizeCandidate(candidate),
	);

	const { matched, missing, extra } = matchCandidates(
		expectedCandidates,
		predictedCandidates,
	);
	return buildCaseScore({
		testCase,
		expectedCandidates,
		predictedCandidates,
		matched,
		missing,
		extra,
	});
}

function rankSemanticCandidates(expected, extras) {
	return extras
		.map((predicted) => ({
			predicted,
			score:
				getTokenOverlapScore(expected.title, predicted.title) * 10 +
				getTokenOverlapScore(expected.summary, predicted.summary) * 3 +
				getTokenOverlapScore(expected.evidenceText, predicted.evidenceText),
		}))
		.sort((left, right) => right.score - left.score)
		.slice(0, 3)
		.map(({ predicted }) => predicted);
}

export async function scoreCaseWithSemanticJudge(testCase, rawPrediction, judge, logger = null) {
	const strictScore = scoreCase(testCase, rawPrediction);
	if (!judge || strictScore.missing.length === 0 || strictScore.extra.length === 0) {
		return {
			strict: strictScore,
			semantic: strictScore,
			judgeStats: {
				judgmentCount: 0,
				cacheHits: 0,
				cacheMisses: 0,
				rescueCount: 0,
				errorCount: 0,
			},
		};
	}

	const remainingMissing = [...strictScore.missing];
	const remainingExtra = [...strictScore.extra];
	const rescuedMatches = [];
	const semanticJudgments = [];
	const judgeStats = {
		judgmentCount: 0,
		cacheHits: 0,
		cacheMisses: 0,
		rescueCount: 0,
		errorCount: 0,
	};

	for (let missingIndex = 0; missingIndex < remainingMissing.length; missingIndex += 1) {
		const expected = remainingMissing[missingIndex];
		const compatibleExtras = rankSemanticCandidates(
			expected,
			remainingExtra.filter(
				(predicted) =>
					predicted.itemType === expected.itemType &&
					predicted.title &&
					expected.title,
			),
		);

		for (const predicted of compatibleExtras) {
			const cachePayload = {
				promptVersion: judge.promptVersion,
				provider: judge.provider,
				model: judge.model,
				expected,
				predicted,
			};
			const cached = judge.cache.get(cachePayload);
			let decision = cached.value;
			if (decision) {
				judgeStats.cacheHits += 1;
				logger?.debug("semantic judge cache hit", {
					caseId: testCase.id,
					expectedTitle: expected.title,
					predictedTitle: predicted.title,
				});
			} else {
				judgeStats.cacheMisses += 1;
				try {
					decision = await judge.compareCandidates({
						testCase,
						expected,
						predicted,
					});
					judge.cache.setByKey(cached.key, decision);
				} catch (error) {
					judgeStats.errorCount += 1;
					logger?.warn("semantic judge comparison failed", {
						caseId: testCase.id,
						expectedTitle: expected.title,
						predictedTitle: predicted.title,
						error: error instanceof Error ? error.message : String(error),
					});
					continue;
				}
			}

			judgeStats.judgmentCount += 1;
			const judgment = {
				expectedTitle: expected.title,
				predictedTitle: predicted.title,
				equivalent: decision.equivalent === true,
				dangerousMismatch: decision.dangerousMismatch === true,
				rationale: decision.rationale ?? "",
			};
			semanticJudgments.push(judgment);

			if (decision.equivalent === true && decision.dangerousMismatch !== true) {
				judgeStats.rescueCount += 1;
				rescuedMatches.push({
					expected,
					predicted,
					fieldMismatches: getFieldMismatchList(expected, predicted),
					semanticRescue: true,
					judgeRationale: decision.rationale ?? "",
				});
				remainingExtra.splice(remainingExtra.indexOf(predicted), 1);
				remainingMissing.splice(missingIndex, 1);
				missingIndex -= 1;
				break;
			}
		}
	}

	const semanticScore = buildCaseScore({
		testCase,
		expectedCandidates: testCase.expectedCandidates.map((candidate) =>
			normalizeCandidate(candidate),
		),
		predictedCandidates: (rawPrediction?.candidates ?? []).map((candidate) =>
			normalizeCandidate(candidate),
		),
		matched: [...strictScore.matched, ...rescuedMatches],
		missing: remainingMissing,
		extra: remainingExtra,
		semanticRescues: rescuedMatches.map((match) => ({
			expectedTitle: match.expected.title,
			predictedTitle: match.predicted.title,
			rationale: match.judgeRationale,
		})),
		semanticJudgments,
	});

	return {
		strict: strictScore,
		semantic: semanticScore,
		judgeStats,
	};
}

function createEmptyBreakdownEntry() {
	return {
		cases: 0,
		exactMatches: 0,
		truePositive: 0,
		falsePositive: 0,
		falseNegative: 0,
		fieldMismatchCount: 0,
	};
}

function accumulateBreakdown(target, key, caseScore) {
	const current = target[key] ?? createEmptyBreakdownEntry();
	current.cases += 1;
	current.exactMatches += caseScore.exactMatch ? 1 : 0;
	current.truePositive += caseScore.truePositive;
	current.falsePositive += caseScore.falsePositive;
	current.falseNegative += caseScore.falseNegative;
	current.fieldMismatchCount += caseScore.fieldMismatchCount;
	target[key] = current;
}

function accumulateItemType(target, key, delta) {
	const current = target[key] ?? {
		expectedCandidates: 0,
		predictedCandidates: 0,
		truePositive: 0,
		falsePositive: 0,
		falseNegative: 0,
		fieldMismatchCount: 0,
	};

	current.expectedCandidates += delta.expectedCandidates ?? 0;
	current.predictedCandidates += delta.predictedCandidates ?? 0;
	current.truePositive += delta.truePositive ?? 0;
	current.falsePositive += delta.falsePositive ?? 0;
	current.falseNegative += delta.falseNegative ?? 0;
	current.fieldMismatchCount += delta.fieldMismatchCount ?? 0;
	target[key] = current;
}

export function aggregateResults(caseScores) {
	const totals = {
		cases: caseScores.length,
		exactMatches: 0,
		expectedCandidates: 0,
		predictedCandidates: 0,
		truePositive: 0,
		falsePositive: 0,
		falseNegative: 0,
		fieldMismatchCount: 0,
		requiresReviewChecks: 0,
		requiresReviewMatches: 0,
		errorCount: 0,
		semanticRescueCount: 0,
		negativeCases: 0,
		negativeCasesWithPredictions: 0,
	};

	const perTag = {};
	const perItemType = {};

	for (const caseScore of caseScores) {
		totals.exactMatches += caseScore.exactMatch ? 1 : 0;
		totals.expectedCandidates += caseScore.expectedCount;
		totals.predictedCandidates += caseScore.predictedCount;
		totals.truePositive += caseScore.truePositive;
		totals.falsePositive += caseScore.falsePositive;
		totals.falseNegative += caseScore.falseNegative;
		totals.fieldMismatchCount += caseScore.fieldMismatchCount;
		totals.requiresReviewChecks += caseScore.requiresReviewChecks;
		totals.requiresReviewMatches += caseScore.requiresReviewMatches;
		totals.errorCount += caseScore.error ? 1 : 0;
		totals.semanticRescueCount += caseScore.semanticRescueCount ?? 0;

		if (caseScore.expectedCount === 0 || caseScore.tags.includes("relevant:none")) {
			totals.negativeCases += 1;
			if (caseScore.predictedCount > 0) {
				totals.negativeCasesWithPredictions += 1;
			}
		}

		for (const tag of caseScore.tags) {
			accumulateBreakdown(perTag, tag, caseScore);
		}

		for (const matched of caseScore.matched) {
			accumulateItemType(perItemType, matched.expected.itemType, {
				expectedCandidates: 1,
				predictedCandidates: 1,
				truePositive: 1,
				fieldMismatchCount: matched.fieldMismatches.length,
			});
		}
		for (const missing of caseScore.missing) {
			accumulateItemType(perItemType, missing.itemType, {
				expectedCandidates: 1,
				falseNegative: 1,
			});
		}
		for (const extra of caseScore.extra) {
			const key = extra.itemType ?? "unknown";
			accumulateItemType(perItemType, key, {
				predictedCandidates: 1,
				falsePositive: 1,
			});
		}
	}

	const precision =
		totals.truePositive + totals.falsePositive === 0
			? 1
			: totals.truePositive / (totals.truePositive + totals.falsePositive);
	const recall =
		totals.truePositive + totals.falseNegative === 0
			? 1
			: totals.truePositive / (totals.truePositive + totals.falseNegative);
	const f1 =
		precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
	const exactMatchRate = totals.cases === 0 ? 1 : totals.exactMatches / totals.cases;
	const falsePositiveRateOnNegativeEmails =
		totals.negativeCases === 0
			? 0
			: totals.negativeCasesWithPredictions / totals.negativeCases;
	const requiresReviewAgreementRate =
		totals.requiresReviewChecks === 0
			? 1
			: totals.requiresReviewMatches / totals.requiresReviewChecks;

	const worstCases = [...caseScores]
		.sort((left, right) => {
			const leftPenalty =
				left.falseNegative + left.falsePositive + left.fieldMismatchCount;
			const rightPenalty =
				right.falseNegative + right.falsePositive + right.fieldMismatchCount;
			return rightPenalty - leftPenalty;
		})
		.slice(0, 10)
		.map((caseScore) => ({
			caseId: caseScore.caseId,
			description: caseScore.description,
			tags: caseScore.tags,
			falseNegative: caseScore.falseNegative,
			falsePositive: caseScore.falsePositive,
			fieldMismatchCount: caseScore.fieldMismatchCount,
		}));

	return {
		totals,
		metrics: {
			precision,
			recall,
			f1,
			exactMatchRate,
			falsePositiveRateOnNegativeEmails,
			requiresReviewAgreementRate,
		},
		perTag,
		perItemType,
		worstCases,
	};
}

function formatPercent(value) {
	return `${(value * 100).toFixed(1)}%`;
}

function renderBreakdownTable(title, breakdown) {
	const keys = Object.keys(breakdown).sort();
	if (keys.length === 0) return `## ${title}\n\nNo data.\n`;

	const lines = [
		`## ${title}`,
		"",
		"| Key | Cases | Exact Match | TP | FP | FN | Field Mismatches |",
		"| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
	];

	for (const key of keys) {
		const entry = breakdown[key];
		const exactRate = entry.cases === 0 ? 0 : entry.exactMatches / entry.cases;
		lines.push(
			`| ${key} | ${entry.cases} | ${formatPercent(exactRate)} | ${entry.truePositive} | ${entry.falsePositive} | ${entry.falseNegative} | ${entry.fieldMismatchCount} |`,
		);
	}

	lines.push("");
	return lines.join("\n");
}

function renderItemTypeTable(breakdown) {
	const keys = Object.keys(breakdown).sort();
	if (keys.length === 0) return "## Per Item Type Breakdown\n\nNo data.\n";

	const lines = [
		"## Per Item Type Breakdown",
		"",
		"| Item Type | Expected | Predicted | TP | FP | FN | Field Mismatches |",
		"| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
	];

	for (const key of keys) {
		const entry = breakdown[key];
		lines.push(
			`| ${key} | ${entry.expectedCandidates} | ${entry.predictedCandidates} | ${entry.truePositive} | ${entry.falsePositive} | ${entry.falseNegative} | ${entry.fieldMismatchCount} |`,
		);
	}

	lines.push("");
	return lines.join("\n");
}

export function renderMarkdownSummary({
	runConfig,
	selection,
	strictAggregate,
	strictCaseScores,
	semanticAggregate = null,
	semanticCaseScores = null,
	judgeSummary = null,
}) {
	function renderAggregateSection(title, aggregate, caseScores) {
		const lines = [
			`## ${title}`,
			"",
			`- Candidate precision: ${formatPercent(aggregate.metrics.precision)}`,
			`- Candidate recall: ${formatPercent(aggregate.metrics.recall)}`,
			`- Candidate F1: ${formatPercent(aggregate.metrics.f1)}`,
			`- Email exact-match rate: ${formatPercent(aggregate.metrics.exactMatchRate)}`,
			`- False-positive rate on negative emails: ${formatPercent(aggregate.metrics.falsePositiveRateOnNegativeEmails)}`,
			`- requiresReview agreement rate: ${formatPercent(aggregate.metrics.requiresReviewAgreementRate)}`,
			"",
			`### ${title} Totals`,
			"",
			`- Expected candidates: ${aggregate.totals.expectedCandidates}`,
			`- Predicted candidates: ${aggregate.totals.predictedCandidates}`,
			`- True positives: ${aggregate.totals.truePositive}`,
			`- False positives: ${aggregate.totals.falsePositive}`,
			`- False negatives: ${aggregate.totals.falseNegative}`,
			`- Field mismatches: ${aggregate.totals.fieldMismatchCount}`,
			`- Model or parse errors: ${aggregate.totals.errorCount}`,
			`- Semantic rescues: ${aggregate.totals.semanticRescueCount ?? 0}`,
			"",
			renderBreakdownTable(`${title} Per Tag Breakdown`, aggregate.perTag),
			renderItemTypeTableForTitle(`${title} Per Item Type Breakdown`, aggregate.perItemType),
			`### ${title} Worst Cases`,
			"",
		];

		if (aggregate.worstCases.length === 0) {
			lines.push("No cases were run.");
		} else {
			for (const worstCase of aggregate.worstCases) {
				const score = caseScores.find((caseScore) => caseScore.caseId === worstCase.caseId);
				lines.push(
					`#### ${worstCase.caseId}`,
					"",
					`${worstCase.description}`,
					"",
					`- Tags: ${worstCase.tags.join(", ")}`,
					`- Missing: ${worstCase.falseNegative}`,
					`- Extra: ${worstCase.falsePositive}`,
					`- Field mismatches: ${worstCase.fieldMismatchCount}`,
				);

				if (score?.missing.length) {
					lines.push(`- Missing titles: ${score.missing.map((candidate) => candidate.title).join(", ")}`);
				}
				if (score?.extra.length) {
					lines.push(`- Extra titles: ${score.extra.map((candidate) => candidate.title).join(", ")}`);
				}
				if (score?.fieldMismatches.length) {
					lines.push(
						`- Field mismatch summary: ${score.fieldMismatches
							.slice(0, 3)
							.map((mismatch) => `${mismatch.title} (${mismatch.field})`)
							.join(", ")}`,
					);
				}
				if (score?.semanticRescues?.length) {
					lines.push(
						`- Semantic rescues: ${score.semanticRescues
							.map((rescue) => `${rescue.expectedTitle} <= ${rescue.predictedTitle}`)
							.join(", ")}`,
					);
				}
				lines.push("");
			}
		}

		return lines;
	}

	const lines = [
		"# Email Extraction Eval Summary",
		"",
		`- Provider: ${runConfig.provider}`,
		`- Model: ${runConfig.model}`,
		`- Temperature: ${runConfig.temperature}`,
		runConfig.preset ? `- Preset: ${runConfig.preset}` : "- Preset: none",
		`- Cases per category: ${runConfig.casesPerCategory ?? "n/a"}`,
		`- Random seed: ${runConfig.randomSeed ?? "n/a"}`,
		`- Min request interval: ${runConfig.minIntervalMs ?? "n/a"} ms`,
		`- Cases run: ${selection.selectedCaseCount} / ${selection.totalCaseCount}`,
		selection.tags.length > 0 ? `- Tag filter: ${selection.tags.join(", ")}` : "- Tag filter: none",
		runConfig.maxCases ? `- Max cases: ${runConfig.maxCases}` : "- Max cases: none",
		"",
	];

	if (judgeSummary) {
		lines.push(
			"## Judge",
			"",
			`- Enabled: yes`,
			`- Judge provider: ${judgeSummary.provider}`,
			`- Judge model: ${judgeSummary.model}`,
			`- Judge cache path: ${judgeSummary.cachePath}`,
			`- Judge cache hits: ${judgeSummary.cacheHits}`,
			`- Judge cache misses: ${judgeSummary.cacheMisses}`,
			`- Judge comparisons: ${judgeSummary.judgmentCount}`,
			`- Judge rescues: ${judgeSummary.rescueCount}`,
			`- Judge errors: ${judgeSummary.errorCount}`,
			"",
		);
	}

	lines.push(...renderAggregateSection("Strict", strictAggregate, strictCaseScores));
	if (semanticAggregate && semanticCaseScores) {
		lines.push(...renderAggregateSection("Semantic-Adjusted", semanticAggregate, semanticCaseScores));
	}

	return lines.join("\n");
}

function renderItemTypeTableForTitle(title, breakdown) {
	const keys = Object.keys(breakdown).sort();
	if (keys.length === 0) return `## ${title}\n\nNo data.\n`;

	const lines = [
		`## ${title}`,
		"",
		"| Item Type | Expected | Predicted | TP | FP | FN | Field Mismatches |",
		"| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
	];

	for (const key of keys) {
		const entry = breakdown[key];
		lines.push(
			`| ${key} | ${entry.expectedCandidates} | ${entry.predictedCandidates} | ${entry.truePositive} | ${entry.falsePositive} | ${entry.falseNegative} | ${entry.fieldMismatchCount} |`,
		);
	}

	lines.push("");
	return lines.join("\n");
}
