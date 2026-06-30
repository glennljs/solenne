import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { captureAiGeneration } from "./llm_analytics";

const originalEnv = {
	POSTHOG_HOST: process.env.POSTHOG_HOST,
	POSTHOG_KEY: process.env.POSTHOG_KEY,
};

function restoreEnv() {
	for (const [key, value] of Object.entries(originalEnv)) {
		if (value === undefined) {
			delete process.env[key];
		} else {
			process.env[key] = value;
		}
	}
}

function baseEvent() {
	return {
		traceId: "trace-123",
		spanName: "quickcreate_parse" as const,
		distinctId: "user-123",
		householdId: "household-123",
		provider: "openrouter",
		model: "openai/gpt-4.1-mini",
		inputTokens: 12,
		outputTokens: 34,
		totalCostUsd: 0.0001,
		httpStatus: 200,
		latencyMs: 1500,
	};
}

describe("captureAiGeneration", () => {
	beforeEach(() => {
		delete process.env.POSTHOG_HOST;
		delete process.env.POSTHOG_KEY;
		vi.restoreAllMocks();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		restoreEnv();
	});

	test("no-ops when backend PostHog env is missing", async () => {
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		await captureAiGeneration(baseEvent());

		expect(fetchMock).not.toHaveBeenCalled();
	});

	test("captures with POSTHOG_KEY and the AI observability payload shape", async () => {
		process.env.POSTHOG_KEY = " phc_project_key ";
		process.env.POSTHOG_HOST = " https://us.i.posthog.com/ ";
		const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => ({
			ok: true,
			status: 200,
		}));
		vi.stubGlobal("fetch", fetchMock);

		await captureAiGeneration(baseEvent());

		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [url, init] = fetchMock.mock.calls[0]!;
		expect(url).toBe("https://us.i.posthog.com/i/v0/e/");
		expect(init).toMatchObject({
			method: "POST",
			headers: { "Content-Type": "application/json" },
		});

		const body = JSON.parse(String(init.body));
		expect(body).toMatchObject({
			api_key: "phc_project_key",
			event: "$ai_generation",
			distinct_id: "user-123",
		});
		expect(body.properties).toMatchObject({
			distinct_id: "user-123",
			$ai_trace_id: "trace-123",
			$ai_span_name: "quickcreate_parse",
			$ai_provider: "openrouter",
			$ai_model: "openai/gpt-4.1-mini",
			$ai_input_tokens: 12,
			$ai_output_tokens: 34,
			$ai_total_cost_usd: 0.0001,
			$ai_http_status: 200,
			$ai_latency: 1.5,
			$groups: { household: "household-123" },
			$process_person_profile: true,
		});
	});

	test("logs rejected captures without throwing", async () => {
		process.env.POSTHOG_KEY = "phc_project_key";
		process.env.POSTHOG_HOST = "https://us.i.posthog.com";
		const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => ({
			ok: false,
			status: 400,
			text: async () => "invalid payload",
		}));
		const warnMock = vi.spyOn(console, "warn").mockImplementation(() => {});
		vi.stubGlobal("fetch", fetchMock);

		await expect(captureAiGeneration(baseEvent())).resolves.toBeUndefined();

		expect(warnMock).toHaveBeenCalledWith(
			"[llm-analytics] capture rejected",
			expect.objectContaining({
				spanName: "quickcreate_parse",
				status: 400,
				body: "invalid payload",
			}),
		);
	});
});
