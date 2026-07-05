import { buildPrompt, getResponseSchema } from "../prompt.mjs";
import { normalizeModelResponse } from "../schema.mjs";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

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
	throw new Error("OpenRouter response is missing message content");
}

export function createOpenRouterAdapter(options = {}) {
	const fetchImpl = options.fetchImpl ?? globalThis.fetch;
	const apiKey = options.apiKey ?? process.env.OPENROUTER_API_KEY;
	const baseUrl = options.baseUrl ?? process.env.OPENROUTER_BASE_URL ?? OPENROUTER_BASE_URL;
	const model = options.model ?? process.env.EMAIL_EVAL_MODEL ?? process.env.OPENROUTER_MODEL;
	const logger = options.logger ?? null;
	const rawMinIntervalMs = Number(
		options.minIntervalMs ?? process.env.EMAIL_EVAL_MIN_INTERVAL_MS ?? 100,
	);
	const temperature = Number(
		options.temperature ??
			process.env.EMAIL_EVAL_TEMPERATURE ??
			process.env.OPENROUTER_TEMPERATURE ??
			0.1,
	);
	const minIntervalMs =
		Number.isFinite(rawMinIntervalMs) && rawMinIntervalMs > 1000
			? rawMinIntervalMs
			: 1000;
	let nextRequestAt = 0;

	if (typeof fetchImpl !== "function") {
		throw new Error("OpenRouter adapter requires fetch support");
	}
	if (!apiKey) throw new Error("Missing OPENROUTER_API_KEY");
	if (!model) throw new Error("Missing model for OpenRouter adapter");

	return {
		provider: "openrouter",
		model,
		temperature,
		minIntervalMs,
		async runCase(testCase) {
			const householdKids = testCase.householdKids ?? [];
			const prompt = buildPrompt(testCase.email, {
				promptTemplateOverride: options.promptTemplateOverride,
				kids: householdKids,
			});
			const now = Date.now();
			const waitMs = Math.max(0, nextRequestAt - now);
			if (waitMs > 0) {
				logger?.debug("openrouter throttle wait", {
					caseId: testCase.id,
					waitMs,
				});
				await sleep(waitMs);
			}
			nextRequestAt = Date.now() + minIntervalMs;
			logger?.info("openrouter request start", {
				caseId: testCase.id,
				model,
				temperature,
				baseUrl,
				promptLength: prompt.length,
			});
			if (logger?.logPrompt) {
				logger.debug("openrouter prompt", {
					caseId: testCase.id,
					prompt,
				});
			}

			const response = await fetchImpl(`${baseUrl}/chat/completions`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${apiKey}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					model,
					temperature,
					messages: [
						{
							role: "system",
							content:
								"You are a precise extraction system for household coordination emails. Return JSON only, match the response schema exactly, return zero candidates for non-actionable emails, and avoid speculative or over-split outputs.",
						},
						{
							role: "user",
							content: prompt,
						},
					],
					response_format: {
						type: "json_schema",
						json_schema: getResponseSchema({
							includeKidName: householdKids.length > 0,
						}),
					},
				}),
			});
			logger?.info("openrouter response received", {
				caseId: testCase.id,
				status: response.status,
				ok: response.ok,
			});

			if (!response.ok) {
				const details = await response.text();
				logger?.error("openrouter http error", {
					caseId: testCase.id,
					status: response.status,
					details,
				});
				throw new Error(
					`OpenRouter request failed: ${response.status} ${details}`,
				);
			}

			const payload = await response.json();
			const rawText = getMessageContent(payload);
			if (logger?.logRawText) {
				logger.debug("openrouter raw text", {
					caseId: testCase.id,
					rawText,
				});
			}
			logger?.info("openrouter response parsed", {
				caseId: testCase.id,
				rawTextLength: rawText.length,
			});
			return {
				rawText,
				payload: normalizeModelResponse(JSON.parse(rawText), testCase.email),
			};
		},
	};
}
