import { buildExtractionText } from "../prompt.mjs";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const JUDGE_PROMPT_VERSION = "semantic-judge-v1";

function sleep(ms) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

function getMessageContent(payload) {
	const content = payload?.choices?.[0]?.message?.content;
	if (typeof content === "string") return content;
	if (Array.isArray(content)) {
		return content
			.map((part) => (part?.type === "text" ? (part.text ?? "") : ""))
			.join("")
			.trim();
	}
	throw new Error("OpenRouter judge response is missing message content");
}

function getJudgeSchema() {
	return {
		name: "semantic_candidate_judge",
		strict: true,
		schema: {
			type: "object",
			additionalProperties: false,
			required: ["equivalent", "dangerousMismatch", "rationale"],
			properties: {
				equivalent: { type: "boolean" },
				dangerousMismatch: { type: "boolean" },
				rationale: { type: "string" },
			},
		},
	};
}

function buildJudgePrompt({ testCase, expected, predicted }) {
	return [
		"You judge whether two extracted candidates refer to the same underlying household coordination obligation.",
		"Return JSON only.",
		"Say equivalent=true only if both candidates refer to the same real-world obligation from the email.",
		"Say dangerousMismatch=true if the predicted candidate changes a critical constraint such as requiredness, amount, due date, event time, location, or the basic nature of the action.",
		"Paraphrases are acceptable.",
		"More generic wording is acceptable only if it does not remove a critical operational constraint.",
		"Do not treat informational or speculative follow-up tasks as equivalent to real obligations.",
		"Use the email context to decide if the pair is actually the same thing.",
		"",
		"Email context:",
		buildExtractionText(testCase.email),
		"",
		`Expected candidate: ${JSON.stringify(expected)}`,
		`Predicted candidate: ${JSON.stringify(predicted)}`,
	].join("\n");
}

export function createOpenRouterJudge(options = {}) {
	const fetchImpl = options.fetchImpl ?? globalThis.fetch;
	const apiKey = options.apiKey ?? process.env.OPENROUTER_API_KEY;
	const baseUrl = options.baseUrl ?? process.env.OPENROUTER_BASE_URL ?? OPENROUTER_BASE_URL;
	const model = options.model ?? process.env.EMAIL_EVAL_JUDGE_MODEL;
	const logger = options.logger ?? null;
	const rawMinIntervalMs = Number(
		options.minIntervalMs ?? process.env.EMAIL_EVAL_JUDGE_MIN_INTERVAL_MS ?? 1000,
	);
	const minIntervalMs =
		Number.isFinite(rawMinIntervalMs) && rawMinIntervalMs > 1000
			? rawMinIntervalMs
			: 1000;
	let nextRequestAt = 0;

	if (typeof fetchImpl !== "function") {
		throw new Error("OpenRouter judge requires fetch support");
	}
	if (!apiKey) throw new Error("Missing OPENROUTER_API_KEY");
	if (!model) {
		throw new Error(
			"Missing EMAIL_EVAL_JUDGE_MODEL or --judge-model for semantic judge",
		);
	}

	return {
		provider: "openrouter",
		model,
		minIntervalMs,
		promptVersion: JUDGE_PROMPT_VERSION,
		async compareCandidates({ testCase, expected, predicted }) {
			const prompt = buildJudgePrompt({ testCase, expected, predicted });
			const now = Date.now();
			const waitMs = Math.max(0, nextRequestAt - now);
			if (waitMs > 0) {
				logger?.debug("semantic judge throttle wait", {
					caseId: testCase.id,
					waitMs,
				});
				await sleep(waitMs);
			}
			nextRequestAt = Date.now() + minIntervalMs;
			logger?.info("semantic judge request start", {
				caseId: testCase.id,
				model,
				promptLength: prompt.length,
			});

			const response = await fetchImpl(`${baseUrl}/chat/completions`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${apiKey}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					model,
					temperature: 0,
					messages: [
						{
							role: "system",
							content:
								"You are a strict semantic equivalence judge for household coordination candidates. Return JSON only and do not explain outside the schema.",
						},
						{
							role: "user",
							content: prompt,
						},
					],
					response_format: {
						type: "json_schema",
						json_schema: getJudgeSchema(),
					},
				}),
			});
			logger?.info("semantic judge response received", {
				caseId: testCase.id,
				status: response.status,
				ok: response.ok,
			});

			if (!response.ok) {
				const details = await response.text();
				logger?.error("semantic judge http error", {
					caseId: testCase.id,
					status: response.status,
					details,
				});
				throw new Error(
					`Semantic judge request failed: ${response.status} ${details}`,
				);
			}

			const payload = await response.json();
			const rawText = getMessageContent(payload);
			logger?.debug("semantic judge raw text", {
				caseId: testCase.id,
				rawText,
			});
			const parsed = JSON.parse(rawText);
			return {
				equivalent: parsed.equivalent === true,
				dangerousMismatch: parsed.dangerousMismatch === true,
				rationale:
					typeof parsed.rationale === "string" ? parsed.rationale : "",
				rawText,
			};
		},
	};
}

