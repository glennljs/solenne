"use node";

import { createHash } from "node:crypto";
import {
	buildExtractionPrompt,
	getExtractionResponseSchema,
} from "@solenne/email-extraction-core";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { env, internalAction } from "./_generated/server";
import { isBillingEnforcementEnabled } from "./billing";
import {
	getJsonChatProvider,
	type JsonChatCompletionResult,
} from "./lib/ai_provider";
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
import { resolveKidNameToKidId } from "./lib/kids";
import { captureAiGeneration } from "./lib/llm_analytics";

type NoExtractionReason =
	| "no_relevance_found"
	| "no_actionable_items_found"
	| "insufficient_content"
	| "unclear_or_ambiguous"
	| "no_candidates_found"
	| "other";

function hashString(value: string): string {
	return createHash("sha256").update(value).digest("hex");
}

function shouldLogRawResponse(): boolean {
	return env.EMAIL_EXTRACTION_LOG_RAW_RESPONSE === "true";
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
		if (isBillingEnforcementEnabled()) {
			const access = await ctx.runQuery(
				internal.billing.getAccessForHousehold,
				{
					householdId: message.householdId,
				},
			);
			if (!access.canProcessLlm) {
				await ctx.runMutation(internal.ingestion.markMessageBillingBlocked, {
					messageId: args.messageId,
					nowTs: Date.now(),
				});
				console.log("[email-extraction] skipped billing blocked", {
					messageId: args.messageId,
				});
				return null;
			}
		}

		const provider = getJsonChatProvider();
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
		const householdKids = message.householdKids ?? [];
		// Fold the kid roster into the input hash so re-forwarding an email after
		// configuring kids re-extracts (and can now tag), while zero-kid
		// households keep their existing hashes and never reprocess.
		const kidHashSuffix =
			householdKids.length > 0
				? `\n\nkids:${householdKids
						.map((kid) => [kid.name, ...kid.aliases].join(","))
						.join(";")}`
				: "";
		const inputHash = hashString(
			`${canonicalized.extractionText}${kidHashSuffix}`,
		);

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
			const providerResult: JsonChatCompletionResult =
				canonicalized.extractionText.length === 0
					? {
							rawText:
								'{"candidates":[],"noCandidateReason":"insufficient_content"}',
							payload: {
								candidates: [],
								noCandidateReason: "insufficient_content",
							},
						}
					: await provider.completeJson({
							systemPrompt:
								"You are a precise extraction system. Return a JSON object that matches the provided schema.",
							userPrompt: buildExtractionPrompt(canonicalized.extractionText, {
								kids: householdKids,
							}),
							responseSchema: getExtractionResponseSchema({
								includeKidName: householdKids.length > 0,
							}),
							temperature: 0.1,
						});
			// Only emit an LLM analytics event when an actual model call happened
			// (the empty-text branch is a local stub, not a generation).
			if (canonicalized.extractionText.length > 0) {
				await captureAiGeneration({
					traceId: runId,
					spanName: "email_extraction",
					distinctId: `household:${message.householdId}`,
					householdId: message.householdId,
					provider: provider.provider,
					model: provider.model,
					inputTokens: providerResult.usage?.inputTokens,
					outputTokens: providerResult.usage?.outputTokens,
					totalCostUsd: providerResult.usage?.totalCostUsd,
					httpStatus: providerResult.httpStatus,
					latencyMs: Date.now() - startedAt,
				});
			}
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
				// Exact/alias match against the household roster; no match → the tag
				// is dropped silently. The model only ever sees and emits names.
				const kidId = resolveKidNameToKidId(householdKids, candidate.kidName);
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
					kidId,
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
			try {
				await ctx.runMutation(internal.billing_metrics.recordProviderCost, {
					householdId: message.householdId,
					feature: "email_extraction",
					provider: provider.provider,
					model: provider.model,
					inputTokens: providerResult.usage?.inputTokens,
					outputTokens: providerResult.usage?.outputTokens,
					totalCostUsd: providerResult.usage?.totalCostUsd,
					idempotencyKey: `email_extraction:${runId}`,
					createdAt: Date.now(),
				});
			} catch (error) {
				// Cost telemetry is observation-only; never fail a completed
				// extraction because the metrics write threw.
				console.error("[email-extraction] cost metric failed", error);
			}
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
			await captureAiGeneration({
				traceId: runId,
				spanName: "email_extraction",
				distinctId: `household:${message.householdId}`,
				householdId: message.householdId,
				provider: provider.provider,
				model: provider.model,
				latencyMs: Date.now() - startedAt,
				isError: true,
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
