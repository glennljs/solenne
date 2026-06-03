const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const DEFAULT_PROVIDER = "openrouter";
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

type ChatCompletionResponse = {
	choices?: Array<{
		message?: {
			content?:
				| string
				| Array<{
						type?: string;
						text?: string;
				  }>;
		};
	}>;
	usage?: {
		prompt_tokens?: number;
		completion_tokens?: number;
		// OpenRouter returns real USD cost here when the request sets usage.include.
		cost?: number;
	};
};

export type JsonChatUsage = {
	inputTokens?: number;
	outputTokens?: number;
	totalCostUsd?: number;
};

export class JsonResponseParseError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "JsonResponseParseError";
	}
}

type JsonChatProviderOptions = {
	providerEnvName?: string;
	modelEnvName?: string;
	timeoutEnvName?: string;
};

type JsonChatCompletionArgs = {
	systemPrompt: string;
	userPrompt: string;
	responseSchema: unknown;
	temperature?: number;
};

export type JsonChatCompletionResult = {
	rawText: string;
	payload: unknown;
	usage?: JsonChatUsage;
	httpStatus?: number;
};

export type JsonChatProvider = {
	provider: string;
	model: string;
	completeJson: (
		args: JsonChatCompletionArgs,
	) => Promise<JsonChatCompletionResult>;
};

function requireEnv(name: string): string {
	const value = process.env[name];
	if (!value) {
		throw new Error(`Missing required environment variable: ${name}`);
	}
	return value;
}

function getMessageContent(response: ChatCompletionResponse): string {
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

function getRequestTimeoutMs(timeoutEnvName: string): number {
	const raw = process.env[timeoutEnvName];
	if (!raw) return DEFAULT_REQUEST_TIMEOUT_MS;
	const parsed = Number(raw);
	return Number.isFinite(parsed) && parsed > 0
		? parsed
		: DEFAULT_REQUEST_TIMEOUT_MS;
}

function getOpenRouterJsonProvider({
	modelEnvName,
	timeoutEnvName,
}: Required<
	Pick<JsonChatProviderOptions, "modelEnvName" | "timeoutEnvName">
>): JsonChatProvider {
	const apiKey = requireEnv("OPENROUTER_API_KEY");
	const model = requireEnv(modelEnvName);
	const baseUrl = process.env.OPENROUTER_BASE_URL ?? OPENROUTER_BASE_URL;

	return {
		provider: "openrouter",
		model,
		completeJson: async ({
			systemPrompt,
			userPrompt,
			responseSchema,
			temperature = 0.1,
		}) => {
			const controller = new AbortController();
			const timeout = setTimeout(
				() => controller.abort(),
				getRequestTimeoutMs(timeoutEnvName),
			);
			let response: Response;
			try {
				response = await fetch(`${baseUrl}/chat/completions`, {
					method: "POST",
					headers: {
						Authorization: `Bearer ${apiKey}`,
						"Content-Type": "application/json",
					},
					signal: controller.signal,
					body: JSON.stringify({
						model,
						temperature,
						messages: [
							{
								role: "system",
								content: systemPrompt,
							},
							{
								role: "user",
								content: userPrompt,
							},
						],
						response_format: {
							type: "json_schema",
							json_schema: responseSchema,
						},
						// Ask OpenRouter to return token usage and real USD cost so we can
						// forward them to LLM analytics.
						usage: { include: true },
					}),
				});
			} finally {
				clearTimeout(timeout);
			}

			if (!response.ok) {
				const details = await response.text();
				throw new Error(
					`OpenRouter completion failed: ${response.status} ${details}`,
				);
			}

			const payload = (await response.json()) as ChatCompletionResponse;
			const rawText = getMessageContent(payload);
			const usage: JsonChatUsage = {
				inputTokens: payload.usage?.prompt_tokens,
				outputTokens: payload.usage?.completion_tokens,
				totalCostUsd: payload.usage?.cost,
			};
			try {
				return {
					rawText,
					payload: JSON.parse(rawText) as unknown,
					usage,
					httpStatus: response.status,
				};
			} catch (error) {
				const message =
					error instanceof Error ? error.message : "invalid_json_response";
				throw new JsonResponseParseError(message);
			}
		},
	};
}

export function getJsonChatProvider({
	providerEnvName = "EMAIL_EXTRACTION_PROVIDER",
	modelEnvName = "OPENROUTER_MODEL",
	timeoutEnvName = "EMAIL_EXTRACTION_TIMEOUT_MS",
}: JsonChatProviderOptions = {}): JsonChatProvider {
	const provider = process.env[providerEnvName] ?? DEFAULT_PROVIDER;
	if (provider === "openrouter") {
		return getOpenRouterJsonProvider({ modelEnvName, timeoutEnvName });
	}
	throw new Error(`Unsupported AI provider: ${provider}`);
}

export function isAbortError(error: unknown): boolean {
	return error instanceof DOMException
		? error.name === "AbortError"
		: error instanceof Error && error.name === "AbortError";
}
