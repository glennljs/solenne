import type { LaunchEvalRequest } from "./types";

const pnpmCommand = "pnpm eval:email --";

const pushPair = (parts: string[], flag: string, value: string) => {
	const trimmed = value.trim();
	if (!trimmed) return;
	parts.push(`--${flag}`, trimmed);
};

export const buildCommandParts = (
	config: LaunchEvalRequest,
	includeOutputDir = false,
) => {
	const parts = [pnpmCommand];
	pushPair(parts, "model", config.model);
	pushPair(parts, "temperature", config.temperature);
	pushPair(parts, "preset", config.preset);
	pushPair(parts, "cases-per-category", config.casesPerCategory);
	pushPair(parts, "max-cases", config.maxCases);
	pushPair(parts, "tags", config.tags);
	pushPair(parts, "case-ids", config.caseIds);
	if (config.semanticJudge) {
		parts.push("--semantic-judge");
		pushPair(parts, "judge-model", config.judgeModel);
	}
	if (config.verbose) parts.push("--verbose");
	if (config.logPrompt) parts.push("--log-prompt");
	if (config.logRawText) parts.push("--log-raw-text");
	if (config.usePromptOverride && config.promptTemplate.trim()) {
		parts.push(
			"--prompt-file",
			includeOutputDir
				? "evals/email/output/<timestamp>/prompt-template.override.txt"
				: "<prompt-template-file>",
		);
	}
	if (includeOutputDir) {
		parts.push("--output-dir", "evals/email/output/<timestamp>");
	}
	return parts;
};

export const buildCommandPreview = (config: LaunchEvalRequest) =>
	buildCommandParts(config, true).join(" ");
