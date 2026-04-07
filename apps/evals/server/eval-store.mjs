import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { OUTPUT_ROOT, parseRunIdToIso, sanitizeRunId } from "./shared.mjs";

async function exists(filePath) {
	try {
		await access(filePath);
		return true;
	} catch {
		return false;
	}
}

async function readTextIfPresent(filePath) {
	return (await exists(filePath)) ? readFile(filePath, "utf8") : null;
}

function buildRunListItem(runId, report, parseError) {
	return {
		id: runId,
		startedAt: parseRunIdToIso(runId),
		model: report?.runConfig?.model ?? null,
		preset: report?.selection?.preset ?? report?.runConfig?.preset ?? null,
		selectedCaseCount: report?.selection?.selectedCaseCount ?? null,
		strictF1: report?.strictAggregate?.metrics?.f1 ?? null,
		semanticF1: report?.semanticAggregate?.metrics?.f1 ?? null,
		exactMatchRate: report?.strictAggregate?.metrics?.exactMatchRate ?? null,
		semanticExactMatchRate:
			report?.semanticAggregate?.metrics?.exactMatchRate ?? null,
		hasSemanticJudge: Boolean(report?.runConfig?.semanticJudge),
		parseError,
	};
}

export async function listRuns(limit = 30) {
	const entries = await readdir(OUTPUT_ROOT, { withFileTypes: true }).catch(
		() => [],
	);
	const runIds = entries
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort((left, right) => right.localeCompare(left))
		.slice(0, limit);

	const runs = await Promise.all(
		runIds.map(async (runId) => {
			const resultsPath = path.join(OUTPUT_ROOT, runId, "results.json");
			const resultsText = await readTextIfPresent(resultsPath);

			if (!resultsText) {
				return buildRunListItem(runId, null, "Missing results.json");
			}

			try {
				const report = JSON.parse(resultsText);
				return buildRunListItem(runId, report, null);
			} catch (error) {
				return buildRunListItem(
					runId,
					null,
					error instanceof Error ? error.message : "Failed to parse results.json",
				);
			}
		}),
	);

	return runs;
}

export async function getRunDetail(runId) {
	const safeRunId = sanitizeRunId(runId);
	if (!safeRunId) {
		return null;
	}

	const runDir = path.join(OUTPUT_ROOT, safeRunId);
	const resultsPath = path.join(runDir, "results.json");
	const summaryPath = path.join(runDir, "summary.md");
	const logPath = path.join(runDir, "run.log");
	const [resultsText, summary, log] = await Promise.all([
		readTextIfPresent(resultsPath),
		readTextIfPresent(summaryPath),
		readTextIfPresent(logPath),
	]);

	let report = null;
	let parseError = null;
	if (resultsText) {
		try {
			report = JSON.parse(resultsText);
		} catch (error) {
			parseError =
				error instanceof Error ? error.message : "Failed to parse results.json";
		}
	} else {
		parseError = "Missing results.json";
	}

	return {
		id: safeRunId,
		startedAt: parseRunIdToIso(safeRunId),
		summary,
		log,
		parseError,
		report,
	};
}
