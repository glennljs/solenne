import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildRunId, OUTPUT_ROOT, REPO_ROOT } from "./shared.mjs";

let currentRun = null;

function pnpmBinary() {
	return process.platform === "win32" ? "pnpm.cmd" : "pnpm";
}

function appendLog(logLines, chunk) {
	const lines = chunk
		.split(/\r?\n/)
		.map((line) => line.trimEnd())
		.filter(Boolean);
	logLines.push(...lines);
	if (logLines.length > 300) {
		logLines.splice(0, logLines.length - 300);
	}
}

function pushPair(parts, flag, value) {
	const trimmed = typeof value === "string" ? value.trim() : "";
	if (!trimmed) return;
	parts.push(`--${flag}`, trimmed);
}

export function getCurrentRun() {
	return currentRun;
}

export async function startRun(config) {
	if (currentRun?.status === "running") {
		const error = new Error("Another eval run is already in progress.");
		error.statusCode = 409;
		throw error;
	}

	const runId = buildRunId();
	const outputDir = path.join(OUTPUT_ROOT, runId);
	await mkdir(outputDir, { recursive: true });
	const args = ["eval:email", "--", "--output-dir", path.relative(REPO_ROOT, outputDir)];

	pushPair(args, "model", config.model);
	pushPair(args, "temperature", config.temperature);
	pushPair(args, "preset", config.preset);
	pushPair(args, "cases-per-category", config.casesPerCategory);
	pushPair(args, "max-cases", config.maxCases);
	pushPair(args, "tags", config.tags);
	pushPair(args, "case-ids", config.caseIds);

	if (config.semanticJudge === true) {
		args.push("--semantic-judge");
		pushPair(args, "judge-model", config.judgeModel);
	}
	if (config.verbose === true) args.push("--verbose");
	if (config.logPrompt === true) args.push("--log-prompt");
	if (config.logRawText === true) args.push("--log-raw-text");
	if (config.usePromptOverride === true && config.promptTemplate.trim()) {
		const promptFile = path.join(outputDir, "prompt-template.override.txt");
		await writeFile(promptFile, `${config.promptTemplate.trim()}\n`, "utf8");
		args.push("--prompt-file", path.relative(REPO_ROOT, promptFile));
	}

	const child = spawn(pnpmBinary(), args, {
		cwd: REPO_ROOT,
		env: process.env,
		stdio: ["ignore", "pipe", "pipe"],
	});
	const logLines = [`$ ${pnpmBinary()} ${args.join(" ")}`];

	currentRun = {
		status: "running",
		runId,
		startedAt: new Date().toISOString(),
		endedAt: null,
		exitCode: null,
		command: `${pnpmBinary()} ${args.join(" ")}`,
		outputDir,
		config,
		logLines,
	};

	child.stdout.on("data", (chunk) => {
		appendLog(logLines, chunk.toString("utf8"));
	});
	child.stderr.on("data", (chunk) => {
		appendLog(logLines, chunk.toString("utf8"));
	});
	child.on("error", (error) => {
		appendLog(logLines, error.message);
		currentRun = {
			...currentRun,
			status: "failed",
			endedAt: new Date().toISOString(),
			exitCode: null,
			logLines: [...logLines],
		};
	});
	child.on("close", (code) => {
		currentRun = {
			...currentRun,
			status: code === 0 ? "completed" : "failed",
			endedAt: new Date().toISOString(),
			exitCode: code,
			logLines: [...logLines],
		};
	});

	return currentRun;
}
