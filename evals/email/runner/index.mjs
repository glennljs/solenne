import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createAdapter } from "../adapters/index.mjs";
import { getEvalCases, selectEvalCases } from "../cases/index.mjs";
import { createSemanticJudge } from "../judge/index.mjs";
import { createRunLogger } from "./logging.mjs";
import {
	aggregateResults,
	renderMarkdownSummary,
	scoreCase,
	scoreCaseWithSemanticJudge,
} from "../scoring/index.mjs";

function parseArgs(argv) {
	const options = {};
	const booleanFlags = new Set([
		"verbose",
		"log-prompt",
		"log-raw-text",
		"semantic-judge",
	]);

	for (let index = 0; index < argv.length; index += 1) {
		const token = argv[index];
		if (token === "--") continue;
		if (!token.startsWith("--")) continue;

		const [rawKey, inlineValue] = token.slice(2).split("=");
		const key = rawKey;
		const consumesNext = inlineValue === undefined && !booleanFlags.has(key);
		const value = inlineValue ?? (consumesNext ? argv[index + 1] : undefined);

		switch (key) {
			case "provider":
				options.provider = value;
				break;
			case "model":
				options.model = value;
				break;
			case "temperature":
				options.temperature = Number(value);
				break;
			case "max-cases":
				options.maxCases = Number(value);
				break;
			case "random-seed":
				options.randomSeed = value;
				break;
			case "preset":
				options.preset = value;
				break;
			case "cases-per-category":
				options.casesPerCategory = Number(value);
				break;
			case "tags":
				options.tags = value
					.split(",")
					.map((tag) => tag.trim())
					.filter(Boolean);
				break;
			case "case-ids":
				options.caseIds = value
					.split(",")
					.map((id) => id.trim())
					.filter(Boolean);
				break;
			case "output-dir":
				options.outputDir = value;
				break;
			case "prompt-file":
				options.promptFile = value;
				break;
			case "min-interval-ms":
				options.minIntervalMs = Number(value);
				break;
			case "semantic-judge":
				options.semanticJudge = true;
				break;
			case "judge-provider":
				options.judgeProvider = value;
				break;
			case "judge-model":
				options.judgeModel = value;
				break;
			case "judge-cache-path":
				options.judgeCachePath = value;
				break;
			case "judge-min-interval-ms":
				options.judgeMinIntervalMs = Number(value);
				break;
			case "verbose":
				options.verbose = true;
				break;
			case "log-prompt":
				options.logPrompt = true;
				break;
			case "log-raw-text":
				options.logRawText = true;
				break;
			default:
				throw new Error(`Unknown option --${key}`);
		}

		if (consumesNext) {
			index += 1;
		}
	}

	return options;
}

function getDefaultOutputDir() {
	const stamp = new Date().toISOString().replace(/[:.]/g, "-");
	return path.join(process.cwd(), "evals", "email", "output", stamp);
}

export async function runEvaluation({
	adapter = null,
	cases = getEvalCases(),
	provider,
	model,
	temperature,
	maxCases,
	randomSeed = process.env.EMAIL_EVAL_RANDOM_SEED ?? "default",
	preset = null,
	casesPerCategory = 2,
	tags = [],
	caseIds = [],
	minIntervalMs = process.env.EMAIL_EVAL_MIN_INTERVAL_MS ?? 100,
	outputDir = process.env.EMAIL_EVAL_OUTPUT_DIR ?? getDefaultOutputDir(),
	verbose = process.env.EMAIL_EVAL_VERBOSE === "true",
	logPrompt = process.env.EMAIL_EVAL_LOG_PROMPT === "true",
	logRawText = process.env.EMAIL_EVAL_LOG_RAW_TEXT === "true",
	promptFile = process.env.EMAIL_EVAL_PROMPT_FILE,
	semanticJudge = process.env.EMAIL_EVAL_SEMANTIC_JUDGE === "true",
	judgeProvider = process.env.EMAIL_EVAL_JUDGE_PROVIDER ?? "openrouter",
	judgeModel = process.env.EMAIL_EVAL_JUDGE_MODEL,
	judgeCachePath = process.env.EMAIL_EVAL_JUDGE_CACHE_PATH,
	judgeMinIntervalMs,
} = {}) {
	const logger = createRunLogger({
		verbose,
		logPrompt,
		logRawText,
	});
	await mkdir(outputDir, { recursive: true });
	let semanticJudgeClient = null;
	try {
		const promptTemplateOverride = promptFile
			? await readFile(promptFile, "utf8")
			: null;
		const selection = selectEvalCases(cases, {
			tags,
			caseIds,
			maxCases,
			preset,
			casesPerCategory,
			randomSeed,
		});
		const activeAdapter =
			adapter ??
			createAdapter({
				provider,
				model,
				temperature,
				minIntervalMs,
				promptTemplateOverride,
				logger,
			});
		semanticJudgeClient = semanticJudge
			? await createSemanticJudge({
					provider: judgeProvider,
					model: judgeModel,
					cachePath: judgeCachePath,
					minIntervalMs: judgeMinIntervalMs,
					logger,
				})
			: null;
		logger.info("email eval run start", {
			provider: activeAdapter.provider,
			model: activeAdapter.model,
			temperature: activeAdapter.temperature,
			preset,
			casesPerCategory,
			randomSeed: selection.randomSeed,
			minIntervalMs: activeAdapter.minIntervalMs ?? null,
			selectedCaseCount: selection.cases.length,
			tags,
			caseIds,
			maxCases: maxCases ?? null,
			outputDir,
			promptFile: promptFile ?? null,
			promptOverrideEnabled: Boolean(promptTemplateOverride?.trim()),
			semanticJudge: semanticJudgeClient
				? {
						provider: semanticJudgeClient.provider,
						model: semanticJudgeClient.model,
						cachePath: semanticJudgeClient.cachePath,
				  }
				: null,
		});

		const strictCaseScores = [];
		const semanticCaseScores = [];
		const judgeSummary = {
			provider: semanticJudgeClient?.provider ?? null,
			model: semanticJudgeClient?.model ?? null,
			cachePath: semanticJudgeClient?.cachePath ?? null,
			cacheHits: 0,
			cacheMisses: 0,
			judgmentCount: 0,
			rescueCount: 0,
			errorCount: 0,
		};
		for (const [index, testCase] of selection.cases.entries()) {
			const startedAt = Date.now();
			logger.info("case start", {
				index: index + 1,
				total: selection.cases.length,
				caseId: testCase.id,
				category: testCase.category,
				tags: testCase.tags,
				expectedCount: testCase.expectedCandidates.length,
			});
			try {
				const result = await activeAdapter.runCase(testCase);
				const scored = semanticJudgeClient
					? await scoreCaseWithSemanticJudge(
							testCase,
							result.payload,
							semanticJudgeClient,
							logger,
						)
					: {
							strict: scoreCase(testCase, result.payload),
							semantic: scoreCase(testCase, result.payload),
							judgeStats: {
								cacheHits: 0,
								cacheMisses: 0,
								judgmentCount: 0,
								rescueCount: 0,
								errorCount: 0,
							},
						};
				const strictCaseScore = {
					...scored.strict,
					rawText: result.rawText,
					error: null,
				};
				const semanticCaseScore = {
					...scored.semantic,
					rawText: result.rawText,
					error: null,
				};
				strictCaseScores.push(strictCaseScore);
				semanticCaseScores.push(semanticCaseScore);
				judgeSummary.cacheHits += scored.judgeStats.cacheHits;
				judgeSummary.cacheMisses += scored.judgeStats.cacheMisses;
				judgeSummary.judgmentCount += scored.judgeStats.judgmentCount;
				judgeSummary.rescueCount += scored.judgeStats.rescueCount;
				judgeSummary.errorCount += scored.judgeStats.errorCount;
				logger.info("case success", {
					caseId: testCase.id,
					durationMs: Date.now() - startedAt,
					predictedCount: strictCaseScore.predictedCount,
					strictTruePositive: strictCaseScore.truePositive,
					strictFalsePositive: strictCaseScore.falsePositive,
					strictFalseNegative: strictCaseScore.falseNegative,
					semanticTruePositive: semanticCaseScore.truePositive,
					semanticFalsePositive: semanticCaseScore.falsePositive,
					semanticFalseNegative: semanticCaseScore.falseNegative,
					semanticRescueCount: semanticCaseScore.semanticRescueCount ?? 0,
					exactMatch: semanticCaseScore.exactMatch,
				});
			} catch (error) {
				const fallback = {
					...scoreCase(testCase, { candidates: [] }),
					rawText: null,
					error: error instanceof Error ? error.message : String(error),
				};
				const strictFallback = {
					...fallback,
					exactMatch: false,
				};
				strictCaseScores.push(strictFallback);
				semanticCaseScores.push({
					...strictFallback,
					semanticRescueCount: 0,
					semanticRescues: [],
					semanticJudgments: [],
				});
				logger.error("case error", {
					caseId: testCase.id,
					durationMs: Date.now() - startedAt,
					error: fallback.error,
				});
			}
		}

		const strictAggregate = aggregateResults(strictCaseScores);
		const semanticAggregate = aggregateResults(semanticCaseScores);
		const runConfig = {
			provider: activeAdapter.provider,
			model: activeAdapter.model,
			temperature: activeAdapter.temperature,
			maxCases: maxCases ?? null,
			randomSeed: selection.randomSeed,
			preset,
			casesPerCategory,
			minIntervalMs: activeAdapter.minIntervalMs ?? null,
			verbose,
			logPrompt,
			logRawText,
			promptOverride:
				promptTemplateOverride && promptFile
					? {
							enabled: true,
							filePath: promptFile,
					  }
					: null,
			semanticJudge: semanticJudgeClient
				? {
						provider: semanticJudgeClient.provider,
						model: semanticJudgeClient.model,
						cachePath: semanticJudgeClient.cachePath,
						minIntervalMs: semanticJudgeClient.minIntervalMs,
				  }
				: null,
		};
		const report = {
			runConfig,
			selection: {
				preset,
				casesPerCategory,
				randomSeed: selection.randomSeed,
				tags,
				caseIds,
				maxCases: maxCases ?? null,
				totalCaseCount: cases.length,
				selectedCaseCount: selection.cases.length,
			},
			strictAggregate,
			semanticAggregate,
			judgeSummary: semanticJudgeClient ? judgeSummary : null,
			strictCaseScores,
			semanticCaseScores,
		};
		logger.info("email eval run complete", {
			cases: semanticAggregate.totals.cases,
			strictExactMatches: strictAggregate.totals.exactMatches,
			semanticExactMatches: semanticAggregate.totals.exactMatches,
			strictPrecision: strictAggregate.metrics.precision,
			semanticPrecision: semanticAggregate.metrics.precision,
			strictRecall: strictAggregate.metrics.recall,
			semanticRecall: semanticAggregate.metrics.recall,
			judgeRescues: judgeSummary.rescueCount,
			judgeComparisons: judgeSummary.judgmentCount,
		});

		await writeFile(
			path.join(outputDir, "results.json"),
			`${JSON.stringify(report, null, 2)}\n`,
			"utf8",
		);
		await writeFile(
			path.join(outputDir, "summary.md"),
			`${renderMarkdownSummary({
				runConfig,
				selection: report.selection,
				strictAggregate,
				strictCaseScores,
				semanticAggregate: semanticJudgeClient ? semanticAggregate : null,
				semanticCaseScores: semanticJudgeClient ? semanticCaseScores : null,
				judgeSummary: semanticJudgeClient ? judgeSummary : null,
			})}\n`,
			"utf8",
		);
		return {
			outputDir,
			report,
		};
	} catch (error) {
		logger.error("email eval setup error", {
			error: error instanceof Error ? error.message : String(error),
		});
		throw error;
	} finally {
		if (semanticJudgeClient) {
			await semanticJudgeClient.cache.save();
		}
		await writeFile(
			path.join(outputDir, "run.log"),
			`${logger.toString()}\n`,
			"utf8",
		);
	}
}

export async function runCli(argv = process.argv.slice(2)) {
	const options = parseArgs(argv);
	const result = await runEvaluation(options);
	process.stdout.write(
		`Email eval complete. Summary: ${path.join(result.outputDir, "summary.md")}\n`,
	);
}
