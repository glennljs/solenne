import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
	buildCandidateFingerprint,
	buildInstructionExtractionPrompt,
	dedupeCandidates,
	getInstructionResponseSchema,
	parseInstructionResponse,
	resolveCandidateTiming,
} from "@solenne/email-extraction-core/shared";
import { getNlEvalCases } from "../cases/index.mjs";
import { loadEvalEnvFiles } from "../../email/runner/env.mjs";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

function parseArgs(argv) {
	const options = {};
	const booleanFlags = new Set(["dry-run", "log-prompt", "log-raw-text"]);
	for (let index = 0; index < argv.length; index += 1) {
		const token = argv[index];
		if (!token.startsWith("--")) continue;
		const [rawKey, inlineValue] = token.slice(2).split("=");
		const consumesNext = inlineValue === undefined && !booleanFlags.has(rawKey);
		const value = inlineValue ?? (consumesNext ? argv[index + 1] : undefined);
		switch (rawKey) {
			case "dry-run":
				options.dryRun = true;
				break;
			case "model":
				options.model = value;
				break;
			case "max-cases":
				options.maxCases = Number(value);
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
			case "log-prompt":
				options.logPrompt = true;
				break;
			case "log-raw-text":
				options.logRawText = true;
				break;
			default:
				throw new Error(`Unknown option --${rawKey}`);
		}
		if (consumesNext) index += 1;
	}
	return options;
}

function selectCases(cases, { caseIds = [], maxCases = null } = {}) {
	let selected = [...cases];
	if (caseIds.length > 0) {
		const wanted = new Set(caseIds);
		selected = selected.filter((testCase) => wanted.has(testCase.id));
	}
	if (Number.isFinite(maxCases) && maxCases > 0) {
		selected = selected.slice(0, maxCases);
	}
	return selected;
}

function getDefaultOutputDir() {
	const stamp = new Date().toISOString().replace(/[:.]/g, "-");
	return path.join(process.cwd(), "evals", "nl", "output", stamp);
}

function requireEnv(name) {
	const value = process.env[name];
	if (!value) throw new Error(`Missing required environment variable: ${name}`);
	return value;
}

function getContent(response) {
	const content = response.choices?.[0]?.message?.content;
	if (typeof content === "string") return content;
	if (Array.isArray(content)) {
		return content
			.map((part) => (part.type === "text" ? (part.text ?? "") : ""))
			.join("")
			.trim();
	}
	throw new Error("Provider response is missing message content");
}

async function callOpenRouter({ prompt, model }) {
	const apiKey = requireEnv("OPENROUTER_API_KEY");
	const baseUrl = process.env.OPENROUTER_BASE_URL ?? OPENROUTER_BASE_URL;
	const response = await fetch(`${baseUrl}/chat/completions`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			model,
			temperature: 0.1,
			messages: [
				{
					role: "system",
					content:
						"You are a precise household instruction extraction system. Return JSON that matches the schema.",
				},
				{ role: "user", content: prompt },
			],
			response_format: {
				type: "json_schema",
				json_schema: getInstructionResponseSchema(),
			},
		}),
	});
	if (!response.ok) {
		throw new Error(
			`OpenRouter failed: ${response.status} ${await response.text()}`,
		);
	}
	const payload = await response.json();
	const rawText = getContent(payload);
	return { rawText, payload: JSON.parse(rawText) };
}

function parseEvalTimestamp(value) {
	const parsed = Date.parse(value);
	return Number.isFinite(parsed) ? parsed : Date.now();
}

function normalizeDrafts(payload, testCase) {
	const parsed = parseInstructionResponse(payload);
	const deduped = dedupeCandidates(parsed.drafts, buildCandidateFingerprint);
	const anchorMs = parseEvalTimestamp(testCase.context.nowIso);
	return {
		needsClarification: parsed.needsClarification,
		drafts: deduped.map((candidate) => {
			const timing = resolveCandidateTiming({
				itemType: candidate.itemType,
				dueText: candidate.dueText,
				startText: candidate.startText,
				endText: candidate.endText,
				allDayHint: candidate.allDayHint,
				sentAt: anchorMs,
				receivedAt: anchorMs,
				timezone: testCase.context.timezone,
				dateFormatPreference: testCase.context.dateFormatPreference,
			});
			return {
				type: candidate.itemType,
				title: candidate.title,
				dueAtIso: timing.dueAt ? new Date(timing.dueAt).toISOString() : null,
				startAtIso: timing.startAt
					? new Date(timing.startAt).toISOString()
					: null,
				endAtIso: timing.endAt ? new Date(timing.endAt).toISOString() : null,
				requiresReview:
					candidate.requiresReview ||
					timing.requiresReviewOverride === true,
			};
		}),
	};
}

function normalizeTitle(value) {
	return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function scoreCase(testCase, actual) {
	const unmatched = [...actual.drafts];
	let truePositive = 0;
	for (const expected of testCase.expectedDrafts) {
		const matchIndex = unmatched.findIndex(
			(draft) =>
				draft.type === expected.type &&
				normalizeTitle(draft.title) === normalizeTitle(expected.title),
		);
		if (matchIndex >= 0) {
			truePositive += 1;
			unmatched.splice(matchIndex, 1);
		}
	}
	const clarificationOk =
		testCase.expectedClarification === true
			? Boolean(actual.needsClarification)
			: true;
	return {
		caseId: testCase.id,
		expectedCount: testCase.expectedDrafts.length,
		predictedCount: actual.drafts.length,
		truePositive,
		falsePositive: unmatched.length,
		falseNegative: Math.max(0, testCase.expectedDrafts.length - truePositive),
		clarificationOk,
		exactMatch:
			clarificationOk &&
			truePositive === testCase.expectedDrafts.length &&
			unmatched.length === 0,
	};
}

async function run() {
	await loadEvalEnvFiles();
	const options = parseArgs(process.argv.slice(2));
	const cases = selectCases(getNlEvalCases(), options);
	if (options.dryRun) {
		process.stdout.write(`Validated ${cases.length} NL eval cases.\n`);
		return;
	}

	const model =
		options.model ??
		process.env.NL_EVAL_MODEL ??
		process.env.EMAIL_EVAL_MODEL ??
		process.env.OPENROUTER_MODEL;
	if (!model) {
		throw new Error("Set NL_EVAL_MODEL, EMAIL_EVAL_MODEL, or OPENROUTER_MODEL");
	}
	const outputDir =
		options.outputDir ?? process.env.NL_EVAL_OUTPUT_DIR ?? getDefaultOutputDir();
	await mkdir(outputDir, { recursive: true });

	const results = [];
	for (const testCase of cases) {
		const prompt = buildInstructionExtractionPrompt(testCase.utterance, {
			nowIso: testCase.context.nowIso,
			timezone: testCase.context.timezone,
			dateFormatPreference: testCase.context.dateFormatPreference,
		});
		if (options.logPrompt) {
			process.stdout.write(`\n[${testCase.id}] prompt\n${prompt}\n`);
		}
		const providerResult = await callOpenRouter({ prompt, model });
		if (options.logRawText) {
			process.stdout.write(`\n[${testCase.id}] raw\n${providerResult.rawText}\n`);
		}
		const actual = normalizeDrafts(providerResult.payload, testCase);
		results.push({
			...scoreCase(testCase, actual),
			actual,
			rawText: providerResult.rawText,
		});
	}

	const exactMatches = results.filter((result) => result.exactMatch).length;
	const report = {
		model,
		caseCount: cases.length,
		exactMatches,
		results,
	};
	await writeFile(
		path.join(outputDir, "results.json"),
		`${JSON.stringify(report, null, 2)}\n`,
	);
	process.stdout.write(
		`NL eval complete: ${exactMatches}/${cases.length} exact matches. Output: ${outputDir}\n`,
	);
}

run().catch((error) => {
	process.stderr.write(
		`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`,
	);
	process.exitCode = 1;
});
