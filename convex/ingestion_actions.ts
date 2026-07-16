"use node";

import { createHash } from "node:crypto";
import {
	buildExtractionPrompt,
	getExtractionResponseSchema,
} from "@solenne/email-extraction-core";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	type ActionCtx,
	action,
	env,
	internalAction,
} from "./_generated/server";
import { reprocessMessageAttachments } from "./attachment_actions";
import { isBillingEnforcementEnabled } from "./billing";
import {
	getJsonChatProvider,
	isAbortError,
	type JsonChatCompletionResult,
	type JsonChatProvider,
	JsonResponseParseError,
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
type ManualReprocessFailureCode =
	| "provider_failed"
	| "parse_failed"
	| "timeout"
	| "stale_timeout";
type MessageForExtraction = Doc<"messages"> & {
	sourceTimezone?: string;
	sourceDateFormatPreference: "month_day" | "day_month";
	householdKids: Array<{
		kidId: Id<"kids">;
		name: string;
		aliases: string[];
	}>;
	attachmentTextBlocks: Array<{
		filename?: string;
		contentType?: string;
		extractedText?: string;
		summary?: string;
	}>;
};
type BeginManualReprocessResult =
	| { status: "started"; runId: Id<"messageExtractionRuns"> }
	| {
			status: "completed";
			runId: Id<"messageExtractionRuns">;
			candidateIds: Id<"extractionCandidates">[];
	  }
	| {
			status: "failed";
			runId: Id<"messageExtractionRuns">;
			failureCode: ManualReprocessFailureCode;
	  }
	| { status: "already_processing"; runId: Id<"messageExtractionRuns"> }
	| { status: "rate_limited"; retryAt: number }
	| {
			status: "blocked";
			reason: "billing_required" | "email_cap" | "not_eligible";
	  };
type StartExtractionRunResult =
	| { status: "started"; runId: Id<"messageExtractionRuns"> }
	| { status: "existing"; runId: Id<"messageExtractionRuns"> };
type ManualReprocessResult =
	| {
			status: "completed";
			runId: Id<"messageExtractionRuns">;
			newCandidateIds: Id<"extractionCandidates">[];
	  }
	| { status: "no_new_items"; runId: Id<"messageExtractionRuns"> }
	| { status: "already_processing"; runId: Id<"messageExtractionRuns"> }
	| { status: "rate_limited"; retryAt: number }
	| {
			status: "blocked";
			reason: "billing_required" | "email_cap" | "not_eligible";
	  }
	| {
			status: "error";
			runId: Id<"messageExtractionRuns"> | null;
			code: ManualReprocessFailureCode;
	  };

const MANUAL_REPROCESS_PROMPT_VERSION = `${EXTRACTION_PROMPT_VERSION}-manual-focus-v3`;
const GUIDANCE_MAX_LENGTH = 500;
const REQUEST_ID_MAX_LENGTH = 128;

const manualReprocessResult = v.union(
	v.object({
		status: v.literal("completed"),
		runId: v.id("messageExtractionRuns"),
		newCandidateIds: v.array(v.id("extractionCandidates")),
	}),
	v.object({
		status: v.literal("no_new_items"),
		runId: v.id("messageExtractionRuns"),
	}),
	v.object({
		status: v.literal("already_processing"),
		runId: v.id("messageExtractionRuns"),
	}),
	v.object({
		status: v.literal("rate_limited"),
		retryAt: v.number(),
	}),
	v.object({
		status: v.literal("blocked"),
		reason: v.union(
			v.literal("billing_required"),
			v.literal("email_cap"),
			v.literal("not_eligible"),
		),
	}),
	v.object({
		status: v.literal("error"),
		runId: v.union(v.id("messageExtractionRuns"), v.null()),
		code: v.union(
			v.literal("provider_failed"),
			v.literal("parse_failed"),
			v.literal("timeout"),
			v.literal("stale_timeout"),
		),
	}),
);

function hashString(value: string): string {
	return createHash("sha256").update(value).digest("hex");
}

function shouldLogRawResponse(): boolean {
	return env.EMAIL_EXTRACTION_LOG_RAW_RESPONSE === "true";
}

function canonicalizeMessage(message: MessageForExtraction): {
	extractionText: string;
} {
	return canonicalizeMessageForExtractionNode({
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
}

function buildExtractionInputHash(args: {
	message: MessageForExtraction;
	extractionText: string;
	focusHint?: string;
	existingCandidateFingerprints?: string[];
}): string {
	const householdKids = args.message.householdKids ?? [];
	const kidHashSuffix =
		householdKids.length > 0
			? `\n\nkids:${householdKids
					.map((kid) => [kid.name, ...kid.aliases].join(","))
					.join(";")}`
			: "";
	const focusHashSuffix = args.focusHint
		? `\n\nmanual-focus:${args.focusHint}`
		: "";
	const existingCandidatesHashSuffix = args.existingCandidateFingerprints
		?.length
		? `\n\nexisting-candidates:${args.existingCandidateFingerprints.join(",")}`
		: "";
	return hashString(
		`${args.extractionText}${kidHashSuffix}${focusHashSuffix}${existingCandidatesHashSuffix}`,
	);
}

function toExistingCandidatePromptInput(
	candidates: Array<{
		itemType: string;
		title: string;
		summary?: string;
		location?: string;
		dueAt?: number;
		startAt?: number;
		endAt?: number;
		allDay?: boolean;
		evidenceText?: string;
		status: string;
	}>,
) {
	return candidates.map((candidate) => ({
		...candidate,
		dueAt:
			candidate.dueAt === undefined
				? undefined
				: new Date(candidate.dueAt).toISOString(),
		startAt:
			candidate.startAt === undefined
				? undefined
				: new Date(candidate.startAt).toISOString(),
		endAt:
			candidate.endAt === undefined
				? undefined
				: new Date(candidate.endAt).toISOString(),
	}));
}

function classifyFailure(error: unknown): ManualReprocessFailureCode {
	if (error instanceof JsonResponseParseError) return "parse_failed";
	if (isAbortError(error)) return "timeout";
	return "provider_failed";
}

async function captureExtractionFailure(args: {
	runId: Id<"messageExtractionRuns">;
	message: MessageForExtraction;
	provider: JsonChatProvider;
	startedAt: number;
	errorMessage: string;
	spanName: "email_extraction" | "email_manual_reprocess";
}) {
	await captureAiGeneration({
		traceId: args.runId,
		spanName: args.spanName,
		distinctId: `household:${args.message.householdId}`,
		householdId: args.message.householdId,
		provider: args.provider.provider,
		model: args.provider.model,
		latencyMs: Date.now() - args.startedAt,
		isError: true,
		errorMessage: args.errorMessage,
	});
}

async function recordProviderCost(
	ctx: ActionCtx,
	args: {
		runId: Id<"messageExtractionRuns">;
		message: MessageForExtraction;
		provider: JsonChatProvider;
		providerResult: JsonChatCompletionResult;
	},
) {
	try {
		await ctx.runMutation(internal.billing_metrics.recordProviderCost, {
			householdId: args.message.householdId,
			feature: "email_extraction",
			provider: args.provider.provider,
			model: args.provider.model,
			inputTokens: args.providerResult.usage?.inputTokens,
			outputTokens: args.providerResult.usage?.outputTokens,
			totalCostUsd: args.providerResult.usage?.totalCostUsd,
			idempotencyKey: `email_extraction:${args.runId}`,
			createdAt: Date.now(),
		});
	} catch (error) {
		console.error("[email-extraction] cost metric failed", error);
	}
}

async function recordParseFailureCost(
	ctx: ActionCtx,
	args: {
		runId: Id<"messageExtractionRuns">;
		message: MessageForExtraction;
		provider: JsonChatProvider;
		error: unknown;
	},
) {
	if (!(args.error instanceof JsonResponseParseError) || !args.error.usage) {
		return;
	}
	await recordProviderCost(ctx, {
		runId: args.runId,
		message: args.message,
		provider: args.provider,
		providerResult: {
			rawText: "",
			payload: null,
			usage: args.error.usage,
			httpStatus: args.error.httpStatus,
		},
	});
}

async function executeExtraction(args: {
	message: MessageForExtraction;
	provider: JsonChatProvider;
	runId: Id<"messageExtractionRuns">;
	startedAt: number;
	focusHint?: string;
	existingCandidates?: ReturnType<typeof toExistingCandidatePromptInput>;
	spanName: "email_extraction" | "email_manual_reprocess";
}) {
	const canonicalized = canonicalizeMessage(args.message);
	const householdKids = args.message.householdKids ?? [];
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
			: await args.provider.completeJson({
					systemPrompt:
						"You are a precise extraction system. Return a JSON object that matches the provided schema.",
					userPrompt: buildExtractionPrompt(canonicalized.extractionText, {
						kids: householdKids,
						focusHint: args.focusHint,
						existingCandidates: args.existingCandidates,
					}),
					responseSchema: getExtractionResponseSchema({
						includeKidName: householdKids.length > 0,
					}),
					temperature: 0.1,
				});

	if (canonicalized.extractionText.length > 0) {
		await captureAiGeneration({
			traceId: args.runId,
			spanName: args.spanName,
			distinctId: `household:${args.message.householdId}`,
			householdId: args.message.householdId,
			provider: args.provider.provider,
			model: args.provider.model,
			inputTokens: providerResult.usage?.inputTokens,
			outputTokens: providerResult.usage?.outputTokens,
			totalCostUsd: providerResult.usage?.totalCostUsd,
			httpStatus: providerResult.httpStatus,
			latencyMs: Date.now() - args.startedAt,
		});
	}
	if (shouldLogRawResponse() && args.spanName === "email_extraction") {
		console.log("[email-extraction] raw llm response", {
			messageId: args.message._id,
			runId: args.runId,
			provider: args.provider.provider,
			model: args.provider.model,
			rawText: providerResult.rawText,
		});
	}

	const parsedCandidates = parseExtractionResponse(providerResult.payload);
	const dedupedCandidates = dedupeCandidates(parsedCandidates, (candidate) =>
		hashString(buildCandidateFingerprint(candidate)),
	).slice(0, 25);
	const resolvedCandidates = dedupedCandidates.map((candidate) => {
		const resolvedTiming = resolveExtractedCandidateTiming({
			itemType: candidate.itemType,
			dueText: candidate.dueText,
			startText: candidate.startText,
			endText: candidate.endText,
			allDayHint: candidate.allDayHint,
			sentAt: args.message.sentAt,
			receivedAt: args.message.receivedAt,
			timezone: args.message.sourceTimezone,
			dateFormatPreference: args.message.sourceDateFormatPreference,
			emailTimezoneOffsetMinutes:
				args.message.sentAtOffsetMinutes ??
				args.message.receivedAtOffsetMinutes,
		});
		const evidence = detectCandidateEvidenceSource(
			candidate.evidenceText,
			args.message.attachmentTextBlocks,
		);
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

	return {
		canonicalized,
		providerResult,
		resolvedCandidates,
		noExtractionReason,
	};
}

export const processMessageExtraction = internalAction({
	args: { messageId: v.id("messages") },
	returns: v.null(),
	handler: async (ctx, args) => {
		console.log("[email-extraction] process start", {
			messageId: args.messageId,
		});
		const message: MessageForExtraction | null = await ctx.runQuery(
			internal.ingestion.getMessageForExtraction,
			{ messageId: args.messageId },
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
		// Preview extractions run for households that are not yet entitled — that
		// is their entire point — so they bypass the canProcessLlm gate. Cost is
		// bounded by the preview attempt counter in tryReservePreviewExtraction.
		if (isBillingEnforcementEnabled() && !message.previewExtraction) {
			const access = await ctx.runQuery(
				internal.billing.getAccessForHousehold,
				{ householdId: message.householdId },
			);
			if (!access.canProcessLlm) {
				await ctx.runMutation(internal.ingestion.markMessageBillingBlocked, {
					messageId: args.messageId,
					nowTs: Date.now(),
				});
				return null;
			}
		}

		const provider = getJsonChatProvider();
		const canonicalized = canonicalizeMessage(message);
		const inputHash = buildExtractionInputHash({
			message,
			extractionText: canonicalized.extractionText,
		});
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
			if (existingRun.status === "completed") {
				await ctx.runMutation(
					internal.email_usage.completeEmailProcessingUsage,
					{ messageId: args.messageId, nowTs: Date.now() },
				);
			}
			return null;
		}

		const startedAt = Date.now();
		const start: StartExtractionRunResult = await ctx.runMutation(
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
		if (start.status === "existing") return null;
		const runId = start.runId;

		try {
			const result = await executeExtraction({
				message,
				provider,
				runId,
				startedAt,
				spanName: "email_extraction",
			});
			await ctx.runMutation(internal.ingestion.completeExtractionRun, {
				runId,
				messageId: message._id,
				candidates: result.resolvedCandidates,
				...(result.noExtractionReason
					? { noExtractionReason: result.noExtractionReason }
					: {}),
				finishedAt: Date.now(),
			});
			await recordProviderCost(ctx, {
				runId,
				message,
				provider,
				providerResult: result.providerResult,
			});
			return null;
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : "email_extraction_failed";
			const failureCode = classifyFailure(error);
			await recordParseFailureCost(ctx, { runId, message, provider, error });
			await captureExtractionFailure({
				runId,
				message,
				provider,
				startedAt,
				errorMessage,
				spanName: "email_extraction",
			});
			await ctx.runMutation(internal.ingestion.failExtractionRun, {
				runId,
				messageId: message._id,
				errorMessage,
				failureCode,
				finishedAt: Date.now(),
			});
			throw error;
		}
	},
});

export const reprocessMessage = action({
	args: {
		messageId: v.id("messages"),
		requestId: v.string(),
		guidance: v.optional(v.string()),
	},
	returns: manualReprocessResult,
	handler: async (ctx, args): Promise<ManualReprocessResult> => {
		const requestId = args.requestId.trim();
		if (requestId.length === 0 || requestId.length > REQUEST_ID_MAX_LENGTH) {
			throw new ConvexError("Invalid reprocess request ID");
		}
		const guidance = args.guidance?.trim();
		if ((guidance?.length ?? 0) > GUIDANCE_MAX_LENGTH) {
			throw new ConvexError(
				"Reprocess guidance must be 500 characters or less",
			);
		}

		const context = await ctx.runQuery(
			internal.ingestion.getManualReprocessContext,
			{ messageId: args.messageId },
		);
		if (!context) {
			return { status: "blocked" as const, reason: "not_eligible" as const };
		}
		const initialMessage: MessageForExtraction | null = await ctx.runQuery(
			internal.ingestion.getMessageForExtraction,
			{ messageId: args.messageId },
		);
		if (!initialMessage) {
			return { status: "blocked" as const, reason: "not_eligible" as const };
		}

		let provider: JsonChatProvider;
		try {
			provider = getJsonChatProvider();
		} catch {
			return {
				status: "error" as const,
				runId: null,
				code: "provider_failed" as const,
			};
		}
		const startedAt = Date.now();
		const initialCanonicalized = canonicalizeMessage(initialMessage);
		const initialInputHash = buildExtractionInputHash({
			message: initialMessage,
			extractionText: initialCanonicalized.extractionText,
			focusHint: guidance,
			existingCandidateFingerprints: context.existingCandidates.map(
				(candidate) => candidate.sourceFingerprint,
			),
		});
		const begin: BeginManualReprocessResult = await ctx.runMutation(
			internal.ingestion.beginManualReprocessRun,
			{
				messageId: args.messageId,
				requestId,
				guidance,
				guidanceHash: guidance ? hashString(guidance) : undefined,
				provider: provider.provider,
				model: provider.model,
				promptVersion: MANUAL_REPROCESS_PROMPT_VERSION,
				inputHash: initialInputHash,
				startedAt,
			},
		);

		if (begin.status === "completed") {
			return begin.candidateIds.length > 0
				? {
						status: "completed" as const,
						runId: begin.runId,
						newCandidateIds: begin.candidateIds,
					}
				: { status: "no_new_items" as const, runId: begin.runId };
		}
		if (begin.status === "failed") {
			return {
				status: "error" as const,
				runId: begin.runId,
				code: begin.failureCode,
			};
		}
		if (begin.status !== "started") return begin;

		const runId = begin.runId;
		let message = initialMessage;
		try {
			if (message.hasAttachments) {
				await reprocessMessageAttachments(ctx, message._id);
				const refreshedMessage: MessageForExtraction | null =
					await ctx.runQuery(internal.ingestion.getMessageForExtraction, {
						messageId: message._id,
					});
				if (!refreshedMessage) throw new Error("Message disappeared");
				message = refreshedMessage;
			}
			const canonicalized = canonicalizeMessage(message);
			const inputHash = buildExtractionInputHash({
				message,
				extractionText: canonicalized.extractionText,
				focusHint: guidance,
				existingCandidateFingerprints: context.existingCandidates.map(
					(candidate) => candidate.sourceFingerprint,
				),
			});
			await ctx.runMutation(internal.ingestion.updateManualReprocessInputHash, {
				runId,
				inputHash,
			});
			const result = await executeExtraction({
				message,
				provider,
				runId,
				startedAt,
				focusHint: guidance,
				existingCandidates: toExistingCandidatePromptInput(
					context.existingCandidates,
				),
				spanName: "email_manual_reprocess",
			});
			const completion: {
				candidateIds: Id<"extractionCandidates">[];
			} = await ctx.runMutation(internal.ingestion.completeExtractionRun, {
				runId,
				messageId: message._id,
				candidates: result.resolvedCandidates,
				...(result.noExtractionReason
					? { noExtractionReason: result.noExtractionReason }
					: {}),
				finishedAt: Date.now(),
			});
			await recordProviderCost(ctx, {
				runId,
				message,
				provider,
				providerResult: result.providerResult,
			});
			return completion.candidateIds.length > 0
				? {
						status: "completed" as const,
						runId,
						newCandidateIds: completion.candidateIds,
					}
				: { status: "no_new_items" as const, runId };
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : "email_reprocess_failed";
			const failureCode = classifyFailure(error);
			await recordParseFailureCost(ctx, { runId, message, provider, error });
			await captureExtractionFailure({
				runId,
				message,
				provider,
				startedAt,
				errorMessage: failureCode,
				spanName: "email_manual_reprocess",
			});
			await ctx.runMutation(internal.ingestion.failExtractionRun, {
				runId,
				messageId: message._id,
				errorMessage,
				failureCode,
				finishedAt: Date.now(),
			});
			return {
				status: "error" as const,
				runId,
				code: failureCode,
			};
		}
	},
});
