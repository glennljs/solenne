"use node";

import { createHash } from "node:crypto";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import {
	EXTRACTION_PROMPT_VERSION,
	buildCandidateFingerprint,
	canonicalizeMessageForExtraction,
	dedupeCandidates,
	parseExtractionResponse,
} from "./lib/email_extraction";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const DEFAULT_PROVIDER = "openrouter";
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

type ExtractionProvider = {
	provider: string;
	model: string;
	extractCandidates: (input: {
		extractionText: string;
	}) => Promise<{ rawText: string; payload: unknown }>;
};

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
};

function requireEnv(name: string): string {
	const value = process.env[name];
	if (!value) {
		throw new Error(`Missing required environment variable: ${name}`);
	}
	return value;
}

function hashString(value: string): string {
	return createHash("sha256").update(value).digest("hex");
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

function getRequestTimeoutMs(): number {
	const raw = process.env.EMAIL_EXTRACTION_TIMEOUT_MS;
	if (!raw) return DEFAULT_REQUEST_TIMEOUT_MS;
	const parsed = Number(raw);
	return Number.isFinite(parsed) && parsed > 0
		? parsed
		: DEFAULT_REQUEST_TIMEOUT_MS;
}

function shouldLogRawResponse(): boolean {
	return process.env.EMAIL_EXTRACTION_LOG_RAW_RESPONSE === "true";
}

function getExtractionSchema() {
	return {
		name: "email_extraction_response",
		strict: true,
		schema: {
			type: "object",
			additionalProperties: false,
			required: ["candidates"],
			properties: {
				candidates: {
					type: "array",
					items: {
						type: "object",
						additionalProperties: false,
						required: [
							"itemType",
							"title",
							"summary",
							"location",
							"dueAtIso",
							"startAtIso",
							"endAtIso",
							"allDay",
							"confidenceScore",
							"requiresReview",
							"evidenceText",
						],
						properties: {
							itemType: {
								type: "string",
								enum: [
									"task",
									"event",
									"deadline",
									"payment",
									"form",
									"pickup",
									"bring",
									"other",
								],
							},
							title: { type: "string" },
							summary: { type: ["string", "null"] },
							location: { type: ["string", "null"] },
							dueAtIso: { type: ["string", "null"] },
							startAtIso: { type: ["string", "null"] },
							endAtIso: { type: ["string", "null"] },
							allDay: { type: ["boolean", "null"] },
							confidenceScore: { type: ["number", "null"] },
							requiresReview: { type: "boolean" },
							evidenceText: { type: ["string", "null"] },
						},
					},
				},
			},
		},
	};
}

function buildPrompt(extractionText: string): string {
	return [
		"You extract household coordination candidates from inbound emails.",
		"Return every meaningful item a household may need to review, track, or act on.",
		"Create standalone candidates only. Do not attempt change detection, threading, or supersession.",
		"Do not collapse multiple obligations into one summary candidate.",
		"If one email contains an event plus a deadline plus something to bring plus a form to complete, return separate candidates for each.",
		"Prefer complete coverage of meaningful operational details over brevity, but do not invent facts that are not grounded in the email.",
		"Use these exact field names in every candidate object: itemType, title, summary, location, dueAtIso, startAtIso, endAtIso, allDay, confidenceScore, requiresReview, evidenceText.",
		"Use these itemType values only: task, event, deadline, payment, form, pickup, bring, other.",
		"Do not use alternate keys like type, kind, category, name, description, or place.",
		"Extract distinct candidates for each of the following when present: dated events, due dates, payments or fees, forms or registrations, pickup or drop-off changes, and bring/pack/wear requirements.",
		"For school and activity emails, actively look for trip dates, response deadlines, permission slips, fees, meeting times, pickup instructions, and required items.",
		"Set requiresReview to true when timing, ownership, or meaning is ambiguous.",
		"Use ISO-8601 timestamps when the email gives enough information to infer them. Otherwise return null.",
		"Keep evidenceText short and grounded in the email.",
		"Example output for a single email with multiple facts:",
		'{"candidates":[{"itemType":"event","title":"Year 4 science field trip","summary":"Field trip to Botanic Gardens","location":"Botanic Gardens","dueAtIso":null,"startAtIso":"2026-04-16T09:00:00Z","endAtIso":null,"allDay":false,"confidenceScore":0.84,"requiresReview":true,"evidenceText":"Field trip to Botanic Gardens on Tuesday, April 16"},{"itemType":"form","title":"Return signed field trip permission slip","summary":"Permission slip required for the Year 4 science field trip","location":null,"dueAtIso":"2026-04-12T23:59:00Z","startAtIso":null,"endAtIso":null,"allDay":false,"confidenceScore":0.78,"requiresReview":true,"evidenceText":"Permission slip due Friday, April 12"},{"itemType":"bring","title":"Pack a sun hat and water bottle","summary":"Items required for the field trip","location":null,"dueAtIso":null,"startAtIso":null,"endAtIso":null,"allDay":null,"confidenceScore":0.76,"requiresReview":false,"evidenceText":"Students should bring a hat and water bottle"}]}',
		"",
		"Email:",
		extractionText,
	].join("\n");
}

function getOpenRouterProvider(): ExtractionProvider {
	const apiKey = requireEnv("OPENROUTER_API_KEY");
	const model = requireEnv("OPENROUTER_MODEL");
	const baseUrl = process.env.OPENROUTER_BASE_URL ?? OPENROUTER_BASE_URL;

	return {
		provider: "openrouter",
		model,
		extractCandidates: async ({ extractionText }) => {
			const controller = new AbortController();
			const timeout = setTimeout(
				() => controller.abort(),
				getRequestTimeoutMs(),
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
						temperature: 0.1,
						messages: [
							{
								role: "system",
								content:
									"You are a precise extraction system. Return a JSON object that matches the provided schema.",
							},
							{
								role: "user",
								content: buildPrompt(extractionText),
							},
						],
						response_format: {
							type: "json_schema",
							json_schema: getExtractionSchema(),
						},
					}),
				});
			} finally {
				clearTimeout(timeout);
			}

			if (!response.ok) {
				const details = await response.text();
				throw new Error(
					`OpenRouter extraction failed: ${response.status} ${details}`,
				);
			}

			const payload = (await response.json()) as ChatCompletionResponse;
			const content = getMessageContent(payload);
			return {
				rawText: content,
				payload: JSON.parse(content) as unknown,
			};
		},
	};
}

function getProvider(): ExtractionProvider {
	const provider = process.env.EMAIL_EXTRACTION_PROVIDER ?? DEFAULT_PROVIDER;
	if (provider === "openrouter") {
		return getOpenRouterProvider();
	}
	throw new Error(`Unsupported extraction provider: ${provider}`);
}

export const processMessageExtraction = internalAction({
	args: { messageId: v.id("messages") },
	returns: v.null(),
	handler: async (ctx, args) => {
		console.log("[email-extraction] process start", {
			messageId: args.messageId,
		});
		const message = await ctx.runQuery(
			internal.ingestion.getMessageForExtraction,
			{
				messageId: args.messageId,
			},
		);
		if (!message || message.status === "archived") {
			console.log("[email-extraction] skipped missing-or-archived", {
				messageId: args.messageId,
			});
			return null;
		}

		const provider = getProvider();
		const canonicalized = canonicalizeMessageForExtraction({
			subject: message.subject,
			fromName: message.fromName,
			fromAddress: message.fromAddress,
			snippet: message.snippet,
			normalizedText: message.normalizedText,
			normalizedHtml: message.normalizedHtml,
			sentAt: message.sentAt,
			receivedAt: message.receivedAt,
		});
		const inputHash = hashString(canonicalized.extractionText);

		const existingRun = await ctx.runQuery(
			internal.ingestion.getExistingRunForInput,
			{
				messageId: args.messageId,
				provider: provider.provider,
				model: provider.model,
				promptVersion: EXTRACTION_PROMPT_VERSION,
				inputHash,
			},
		);
		if (existingRun) {
			console.log("[email-extraction] skipped existing run", {
				messageId: args.messageId,
				runId: existingRun._id,
				status: existingRun.status,
			});
			return null;
		}

		const startedAt = Date.now();
		const runId: Id<"messageExtractionRuns"> = await ctx.runMutation(
			internal.ingestion.startExtractionRun,
			{
				messageId: message._id,
				householdId: message.householdId,
				sourceId: message.sourceId,
				provider: provider.provider,
				model: provider.model,
				promptVersion: EXTRACTION_PROMPT_VERSION,
				inputHash,
				startedAt,
			},
		);
		console.log("[email-extraction] run started", {
			messageId: message._id,
			runId,
			provider: provider.provider,
			model: provider.model,
			inputLength: canonicalized.extractionText.length,
		});

		try {
			const providerResult =
				canonicalized.extractionText.length === 0
					? { rawText: '{"candidates":[]}', payload: { candidates: [] } }
					: await provider.extractCandidates(canonicalized);
			if (shouldLogRawResponse()) {
				console.log("[email-extraction] raw llm response", {
					messageId: message._id,
					runId,
					provider: provider.provider,
					model: provider.model,
					rawText: providerResult.rawText,
				});
			}
			const parsedCandidates = parseExtractionResponse(providerResult.payload);
			const dedupedCandidates = dedupeCandidates(
				parsedCandidates,
				(candidate) => hashString(buildCandidateFingerprint(candidate)),
			).slice(0, 25);
			console.log("[email-extraction] provider completed", {
				messageId: message._id,
				runId,
				candidateCount: dedupedCandidates.length,
			});

			await ctx.runMutation(internal.ingestion.completeExtractionRun, {
				runId,
				messageId: message._id,
				candidates: dedupedCandidates,
				finishedAt: Date.now(),
			});
			console.log("[email-extraction] run completed", {
				messageId: message._id,
				runId,
			});
			return null;
		} catch (error) {
			const messageText =
				error instanceof Error ? error.message : "email_extraction_failed";
			console.error("[email-extraction] run failed", {
				messageId: message._id,
				runId,
				errorMessage: messageText,
			});
			await ctx.runMutation(internal.ingestion.failExtractionRun, {
				runId,
				messageId: message._id,
				errorMessage: messageText,
				finishedAt: Date.now(),
			});
			throw error;
		}
	},
});
