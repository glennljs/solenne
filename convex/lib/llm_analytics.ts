// PostHog LLM analytics capture for Convex (backend) AI call sites.
//
// All of Solenne's LLM calls run server-side in Convex, so this is where we emit
// PostHog `$ai_generation` events for LLM observability (tokens, latency, cost,
// errors, per-feature/model breakdowns). We POST directly to PostHog's capture
// endpoint with `fetch` rather than using `posthog-node`/`@posthog/ai`: it works in
// both Convex runtimes, needs no dependency, avoids the background-flush/`shutdown()`
// lifecycle friction of `posthog-node` in frozen isolates, and is consistent with how
// the rest of the backend talks to OpenRouter.
//
// Privacy: we send metadata only. We deliberately do NOT send `$ai_input` /
// `$ai_output_choices` because prompts contain email bodies and household PII.

import { env } from "../_generated/server";

const POSTHOG_CAPTURE_PATH = "/i/v0/e/";

export type AiGenerationEvent = {
	/** Groups related generations (e.g. a multi-step assistant turn). -> $ai_trace_id */
	traceId: string;
	/** Which feature produced this generation. -> $ai_span_name */
	spanName:
		| "assistant_chat"
		| "email_extraction"
		| "email_manual_reprocess"
		| "quickcreate_parse"
		| "attachment_extraction";
	/** PostHog person key: a Convex userId when known, else `household:<id>`. */
	distinctId: string;
	/** Household this generation belongs to. Emitted as the `household` group. */
	householdId: string;
	/** -> $ai_provider (e.g. "openrouter") */
	provider: string;
	/** -> $ai_model */
	model: string;
	/** -> $ai_input_tokens */
	inputTokens?: number;
	/** -> $ai_output_tokens */
	outputTokens?: number;
	/** -> $ai_total_cost_usd (real cost passed through from OpenRouter) */
	totalCostUsd?: number;
	/** Wall-clock latency in milliseconds; converted to seconds for PostHog. */
	latencyMs?: number;
	/** -> $ai_http_status */
	httpStatus?: number;
	/** -> $ai_is_error */
	isError?: boolean;
	/** -> $ai_error */
	errorMessage?: string;
};

/**
 * Fire-and-(awaited)-forget capture of one `$ai_generation` event. Fail-soft: never
 * throws, so analytics can never break an AI turn. No-ops silently when
 * POSTHOG_KEY / POSTHOG_HOST are unset (e.g. local/dev deployments), mirroring the
 * frontend's `import.meta.env.PROD` gating.
 */
export async function captureAiGeneration(
	event: AiGenerationEvent,
): Promise<void> {
	try {
		const apiKey = env.POSTHOG_KEY?.trim();
		const host = env.POSTHOG_HOST?.trim();
		if (!apiKey || !host) return;

		const properties: Record<string, unknown> = {
			distinct_id: event.distinctId,
			$ai_trace_id: event.traceId,
			$ai_span_name: event.spanName,
			$ai_provider: event.provider,
			$ai_model: event.model,
			// Group LLM analytics by household so dashboards can break down per household.
			$groups: { household: event.householdId },
			// `household:<id>` distinct ids are synthetic system actors, not people; don't
			// create person profiles for them (respects PostHog `identified_only`).
			$process_person_profile: !event.distinctId.startsWith("household:"),
		};
		if (event.inputTokens !== undefined)
			properties.$ai_input_tokens = event.inputTokens;
		if (event.outputTokens !== undefined)
			properties.$ai_output_tokens = event.outputTokens;
		if (event.totalCostUsd !== undefined)
			properties.$ai_total_cost_usd = event.totalCostUsd;
		if (event.latencyMs !== undefined)
			properties.$ai_latency = event.latencyMs / 1000; // PostHog expects seconds
		if (event.httpStatus !== undefined)
			properties.$ai_http_status = event.httpStatus;
		if (event.isError !== undefined) properties.$ai_is_error = event.isError;
		if (event.errorMessage !== undefined)
			properties.$ai_error = event.errorMessage;

		const url = `${host.replace(/\/$/, "")}${POSTHOG_CAPTURE_PATH}`;
		const response = await fetch(url, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				api_key: apiKey,
				event: "$ai_generation",
				distinct_id: event.distinctId,
				properties,
				timestamp: new Date().toISOString(),
			}),
		});
		if (!response.ok) {
			console.warn("[llm-analytics] capture rejected", {
				spanName: event.spanName,
				status: response.status,
				body: (await response.text()).slice(0, 500),
			});
		}
	} catch (error) {
		console.warn("[llm-analytics] capture failed", {
			spanName: event.spanName,
			errorMessage: error instanceof Error ? error.message : String(error),
		});
	}
}
