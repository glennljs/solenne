import { buildCommandPreview } from "./command";
import type { LaunchEvalRequest } from "./types";

const baseConfig: LaunchEvalRequest = {
	model: "openai/gpt-5.4-mini",
	temperature: "0.1",
	preset: "smoke",
	casesPerCategory: "2",
	maxCases: "",
	tags: "ambiguous,bad-english",
	caseIds: "",
	semanticJudge: true,
	judgeModel: "openai/gpt-5.4-mini",
	verbose: true,
	logPrompt: false,
	logRawText: true,
	usePromptOverride: true,
	promptTemplate: "Override instructions",
};

test("buildCommandPreview includes enabled flags in CLI order", () => {
	expect(buildCommandPreview(baseConfig)).toBe(
		"pnpm eval:email -- --model openai/gpt-5.4-mini --temperature 0.1 --preset smoke --cases-per-category 2 --tags ambiguous,bad-english --semantic-judge --judge-model openai/gpt-5.4-mini --verbose --log-raw-text --prompt-file evals/email/output/<timestamp>/prompt-template.override.txt --output-dir evals/email/output/<timestamp>",
	);
});

test("buildCommandPreview omits empty optional values", () => {
	expect(
		buildCommandPreview({
			...baseConfig,
			model: "",
			temperature: "",
			preset: "",
			casesPerCategory: "",
			tags: "",
			semanticJudge: false,
			judgeModel: "",
			verbose: false,
			logRawText: false,
			usePromptOverride: false,
			promptTemplate: "",
		}),
	).toBe("pnpm eval:email -- --output-dir evals/email/output/<timestamp>");
});
