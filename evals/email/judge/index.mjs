import path from "node:path";
import { SemanticJudgeCache } from "./cache.mjs";
import { createOpenRouterJudge } from "./openrouter.mjs";

function getDefaultCachePath() {
	return path.join(process.cwd(), "evals", "email", "cache", "semantic-judge-cache.json");
}

export async function createSemanticJudge(options = {}) {
	const provider = options.provider ?? process.env.EMAIL_EVAL_JUDGE_PROVIDER ?? "openrouter";
	const cachePath =
		options.cachePath ??
		process.env.EMAIL_EVAL_JUDGE_CACHE_PATH ??
		getDefaultCachePath();
	const logger = options.logger ?? null;

	if (provider !== "openrouter") {
		throw new Error(`Unsupported semantic judge provider: ${provider}`);
	}

	const cache = new SemanticJudgeCache(cachePath, logger);
	await cache.load();
	const judge = createOpenRouterJudge({ ...options, logger });

	return {
		...judge,
		cache,
		cachePath,
	};
}
