import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createOpenRouterAdapter } from "../adapters/openrouter.mjs";
import { buildCandidate, buildCase, buildEmail } from "../cases/helpers.mjs";
import { runEvaluation } from "../runner/index.mjs";

test("runner writes summary and results and respects filters", async () => {
	const tempDir = await mkdtemp(path.join(os.tmpdir(), "email-eval-"));
	const cases = [
		buildCase({
			id: "runner-positive",
			description: "Positive fee reminder",
			tags: ["relevant:some", "payment"],
			email: buildEmail({
				subject: "Trip fee due",
				snippet: "Fee due Friday",
				normalizedText: "Please pay the trip fee by Friday.",
			}),
			expectedCandidates: [
				buildCandidate({
					itemType: "payment",
					title: "Pay trip fee",
					dueAtIso: "2026-04-03T23:59:00+08:00",
				}),
			],
		}),
		buildCase({
			id: "runner-negative",
			description: "Marketing email",
			tags: ["relevant:none", "marketing"],
			email: buildEmail({
				subject: "Sale starts now",
				snippet: "New arrivals",
				normalizedText: "Browse our spring collection.",
			}),
			expectedCandidates: [],
		}),
	];

	const adapter = {
		provider: "mock",
		model: "mock-model",
		temperature: 0,
		async runCase(testCase) {
			if (testCase.id === "runner-positive") {
				return {
					rawText: '{"candidates":[{"itemType":"payment","title":"Pay trip fee","dueAtIso":"2026-04-03T15:59:00Z","requiresReview":false}]}',
					payload: {
						candidates: [
							{
								itemType: "payment",
								title: "Pay trip fee",
								dueAtIso: "2026-04-03T15:59:00Z",
								requiresReview: false,
							},
						],
					},
				};
			}

			return {
				rawText: '{"candidates":[]}',
				payload: { candidates: [] },
			};
		},
	};

	try {
		const result = await runEvaluation({
			adapter,
			cases,
			tags: ["payment"],
			maxCases: 1,
			outputDir: tempDir,
		});

		assert.equal(result.report.selection.selectedCaseCount, 1);
		assert.equal(result.report.strictAggregate.metrics.exactMatchRate, 1);
		assert.equal(result.report.semanticAggregate.metrics.exactMatchRate, 1);

		const summary = await readFile(path.join(tempDir, "summary.md"), "utf8");
		const rawResults = await readFile(path.join(tempDir, "results.json"), "utf8");
		const runLog = await readFile(path.join(tempDir, "run.log"), "utf8");

		assert.match(summary, /Email Extraction Eval Summary/);
		assert.match(rawResults, /runner-positive/);
		assert.match(runLog, /email eval run start/);
		assert.match(runLog, /case start/);
		assert.match(runLog, /runner-positive/);
	} finally {
		await rm(tempDir, { recursive: true, force: true });
	}
});

test("openrouter adapter enforces a minimum one-second gap between requests", async () => {
	let callCount = 0;
	const startedAt = [];
	const adapter = createOpenRouterAdapter({
		apiKey: "test-key",
		model: "test-model",
		minIntervalMs: 1000,
		fetchImpl: async () => {
			startedAt.push(Date.now());
			callCount += 1;
			return {
				ok: true,
				async json() {
					return {
						choices: [
							{
								message: {
									content: '{"candidates":[]}',
								},
							},
						],
					};
				},
			};
		},
	});

	const testCase = buildCase({
		id: "throttle-case",
		description: "Throttle probe",
		tags: ["relevant:none"],
		email: buildEmail({
			subject: "No-op",
			snippet: "No-op",
			normalizedText: "No-op",
		}),
		expectedCandidates: [],
	});

	await adapter.runCase(testCase);
	await adapter.runCase(testCase);

	assert.equal(callCount, 2);
	assert.ok(startedAt[1] - startedAt[0] >= adapter.minIntervalMs - 25);
});
