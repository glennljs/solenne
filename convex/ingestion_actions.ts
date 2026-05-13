"use node";

import { createHash } from "node:crypto";
import {
	buildExtractionPrompt,
	getExtractionResponseSchema,
} from "@solenne/email-extraction-core";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction } from "./_generated/server";
import {
	buildCandidateFingerprint,
	dedupeCandidates,
	detectCandidateEvidenceSource,
	EXTRACTION_PROMPT_VERSION,
	parseExtractionResponse,
	parseNoCandidateReason,
} from "./lib/email_extraction";
import { canonicalizeMessageForExtractionNode } from "./lib/email_extraction_node";
import { resolveExtractedCandidateTiming } from "./lib/email_timing";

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

type NoExtractionReason =
	| "no_relevance_found"
	| "no_actionable_items_found"
	| "insufficient_content"
	| "unclear_or_ambiguous"
	| "no_candidates_found"
	| "other";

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
								content: buildExtractionPrompt(extractionText),
							},
						],
						response_format: {
							type: "json_schema",
							json_schema: getExtractionResponseSchema(),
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
		if (
			!message ||
			message.status === "archived" ||
			message.status === "capped"
		) {
			console.log("[email-extraction] skipped missing-or-archived", {
				messageId: args.messageId,
			});
			return null;
		}

		const provider = getProvider();
		const canonicalized = canonicalizeMessageForExtractionNode({
			subject: message.subject,
			fromName: message.fromName,
			fromAddress: message.fromAddress,
			snippet: message.snippet,
			normalizedText: message.normalizedText,
			normalizedHtml: message.normalizedHtml,
			attachmentTextBlocks: message.attachmentTextBlocks,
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
			if (existingRun.status === "completed") {
				await ctx.runMutation(
					internal.email_usage.completeEmailProcessingUsage,
					{
						messageId: args.messageId,
						nowTs: Date.now(),
					},
				);
			}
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
					? {
							rawText:
								'{"candidates":[],"noCandidateReason":"insufficient_content"}',
							payload: {
								candidates: [],
								noCandidateReason: "insufficient_content",
							},
						}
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
			const resolvedCandidates = dedupedCandidates.map((candidate) => {
				const resolvedTiming = resolveExtractedCandidateTiming({
					itemType: candidate.itemType,
					dueText: candidate.dueText,
					startText: candidate.startText,
					endText: candidate.endText,
					allDayHint: candidate.allDayHint,
					sentAt: message.sentAt,
					receivedAt: message.receivedAt,
					timezone: message.sourceTimezone,
					dateFormatPreference: message.sourceDateFormatPreference,
					emailTimezoneOffsetMinutes:
						message.sentAtOffsetMinutes ?? message.receivedAtOffsetMinutes,
				});
				const evidence = detectCandidateEvidenceSource(
					candidate.evidenceText,
					message.attachmentTextBlocks,
				);
				return {
					actionability: candidate.actionability,
					itemType: candidate.itemType,
					title: candidate.title,
					summary: candidate.summary,
					location: candidate.location,
					dueAt: resolvedTiming.dueAt,
					startAt: resolvedTiming.startAt,
					endAt: resolvedTiming.endAt,
					allDay: resolvedTiming.allDay,
					confidenceScore: candidate.confidenceScore,
					requiresReview:
						candidate.requiresReview ||
						resolvedTiming.requiresReviewOverride === true,
					evidenceText: candidate.evidenceText,
					evidenceSource: evidence.evidenceSource,
					attachmentFilename: evidence.attachmentFilename,
					sourceFingerprint: candidate.sourceFingerprint,
				};
			});
			const noExtractionReason: NoExtractionReason | undefined =
				resolvedCandidates.length === 0
					? canonicalized.extractionText.length === 0
						? "insufficient_content"
						: (parseNoCandidateReason(providerResult.payload) ??
							"no_candidates_found")
					: undefined;
			console.log("[email-extraction] provider completed", {
				messageId: message._id,
				runId,
				candidateCount: resolvedCandidates.length,
				noExtractionReason,
			});

			await ctx.runMutation(internal.ingestion.completeExtractionRun, {
				runId,
				messageId: message._id,
				candidates: resolvedCandidates,
				...(noExtractionReason ? { noExtractionReason } : {}),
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
