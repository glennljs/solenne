import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	internalMutation,
	internalQuery,
	type MutationCtx,
	mutation,
	type QueryCtx,
	query,
} from "./_generated/server";
import {
	getHouseholdBillingAccess,
	requireHouseholdPlanningWriteAccess,
} from "./billing";
import { safeRecordBillingMetricEventForMutation } from "./billing_metrics";
import { applyCreateItem } from "./items";
import {
	actionabilityValidator,
	normalizeActionability,
} from "./lib/actionability";
import {
	normalizeEditablePlanningRecordFields,
	validateEditablePlanningRecordTiming,
} from "./lib/editable_planning_record";
import { extractGmailForwardingVerification } from "./lib/gmail_forwarding_verification";
import { requireHouseholdMember } from "./lib/helpers";
import { listActiveKidsForHousehold, requireKidInHousehold } from "./lib/kids";
import {
	getCandidateMessagesById,
	listPendingReviewCandidatesByHousehold,
	serializeReviewCandidateForApp,
} from "./lib/review_queue";

const GMAIL_FORWARDING_VERIFICATION_PARSE_VERSION = 2;
const itemType = v.union(
	v.literal("task"),
	v.literal("event"),
	v.literal("deadline"),
	v.literal("payment"),
	v.literal("form"),
	v.literal("pickup"),
	v.literal("bring"),
	v.literal("other"),
);
const noExtractionReason = v.union(
	v.literal("no_relevance_found"),
	v.literal("no_actionable_items_found"),
	v.literal("insufficient_content"),
	v.literal("unclear_or_ambiguous"),
	v.literal("no_candidates_found"),
	v.literal("other"),
);
const extractionCandidateEvidenceSource = v.union(
	v.literal("body"),
	v.literal("attachment"),
);
const manualReprocessFailureCode = v.union(
	v.literal("provider_failed"),
	v.literal("parse_failed"),
	v.literal("timeout"),
	v.literal("stale_timeout"),
);
const manualReprocessBlockedReason = v.union(
	v.literal("billing_required"),
	v.literal("email_cap"),
	v.literal("not_eligible"),
);
const beginManualReprocessResult = v.union(
	v.object({
		status: v.literal("started"),
		runId: v.id("messageExtractionRuns"),
	}),
	v.object({
		status: v.literal("completed"),
		runId: v.id("messageExtractionRuns"),
		candidateIds: v.array(v.id("extractionCandidates")),
	}),
	v.object({
		status: v.literal("failed"),
		runId: v.id("messageExtractionRuns"),
		failureCode: manualReprocessFailureCode,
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
		reason: manualReprocessBlockedReason,
	}),
);
const startExtractionRunResult = v.union(
	v.object({
		status: v.literal("started"),
		runId: v.id("messageExtractionRuns"),
	}),
	v.object({
		status: v.literal("existing"),
		runId: v.id("messageExtractionRuns"),
	}),
);

export const MANUAL_REPROCESS_GUIDANCE_MAX_LENGTH = 500;
export const MANUAL_REPROCESS_REQUEST_ID_MAX_LENGTH = 128;
export const MANUAL_REPROCESS_LIMIT = 3;
export const MANUAL_REPROCESS_LIMIT_WINDOW_MS = 24 * 60 * 60 * 1000;
export const EXTRACTION_RUN_STALE_AFTER_MS = 10 * 60 * 1000;
const persistedCandidateValidator = v.object({
	actionability: v.optional(actionabilityValidator),
	itemType,
	title: v.string(),
	summary: v.optional(v.string()),
	location: v.optional(v.string()),
	dueAt: v.optional(v.number()),
	startAt: v.optional(v.number()),
	endAt: v.optional(v.number()),
	allDay: v.optional(v.boolean()),
	confidenceScore: v.optional(v.number()),
	requiresReview: v.boolean(),
	evidenceText: v.optional(v.string()),
	evidenceSource: v.optional(extractionCandidateEvidenceSource),
	attachmentFilename: v.optional(v.string()),
	kidId: v.optional(v.id("kids")),
	sourceFingerprint: v.string(),
});
const editableOptionalString = v.union(v.string(), v.null());
const editableOptionalNumber = v.union(v.number(), v.null());
const editableOptionalBoolean = v.union(v.boolean(), v.null());
const editableCandidateFields = {
	actionability: actionabilityValidator,
	itemType,
	title: v.string(),
	summary: editableOptionalString,
	location: editableOptionalString,
	dueAt: editableOptionalNumber,
	startAt: editableOptionalNumber,
	endAt: editableOptionalNumber,
	allDay: editableOptionalBoolean,
} as const;

function normalizeEditableCandidatePatch(args: {
	actionability: "action" | "fyi";
	itemType: Doc<"extractionCandidates">["itemType"];
	title: string;
	summary: string | null;
	location: string | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
}) {
	const normalized = normalizeEditablePlanningRecordFields(args);
	return {
		actionability: normalizeActionability(args.actionability),
		itemType: args.itemType,
		...normalized,
	};
}

const itemMatchesPromotedCandidate = (
	item: Doc<"items">,
	candidate: Doc<"extractionCandidates">,
) =>
	item.origin === "ai" &&
	item.messageId === candidate.messageId &&
	item.sourceId === candidate.sourceId &&
	item.createdAt === candidate.updatedAt;

const summarizeExtractionRun = (
	run: Doc<"messageExtractionRuns"> | undefined,
) =>
	run
		? {
				status: run.status,
				candidateCount: run.candidateCount,
				noExtractionReason: run.noExtractionReason,
			}
		: null;

const isExtractionProcessing = (
	message: Doc<"messages">,
	latestExtractionRun: Doc<"messageExtractionRuns"> | undefined,
) => {
	if (latestExtractionRun) {
		return latestExtractionRun.status === "running";
	}

	// "withheld" is stored-but-intentionally-not-processed (read-only mode), so it
	// must never render as a processing spinner — only genuine in-flight
	// "received" messages do.
	return message.status === "received";
};

async function getPromotedItemByCandidateId(
	ctx: QueryCtx,
	messageId: Id<"messages">,
	candidates: Doc<"extractionCandidates">[],
) {
	const promotedCandidates = candidates.filter(
		(candidate) => candidate.status === "promoted",
	);
	if (promotedCandidates.length === 0) {
		return new Map<Id<"extractionCandidates">, Doc<"items">>();
	}

	const promotedItems = await ctx.db
		.query("items")
		.withIndex("by_messageId", (q) => q.eq("messageId", messageId))
		.collect();
	const itemByCandidateId = new Map<Id<"extractionCandidates">, Doc<"items">>();

	for (const candidate of promotedCandidates) {
		const matchingItem = promotedItems.find((item) =>
			itemMatchesPromotedCandidate(item, candidate),
		);
		if (matchingItem) {
			itemByCandidateId.set(candidate._id, matchingItem);
		}
	}

	return itemByCandidateId;
}

async function upsertGmailForwardingVerificationRecord(
	ctx: MutationCtx,
	message: Doc<"messages">,
	verification: NonNullable<
		ReturnType<typeof extractGmailForwardingVerification>
	>,
) {
	const existing = await ctx.db
		.query("gmailForwardingVerifications")
		.withIndex("by_messageId", (q) => q.eq("messageId", message._id))
		.unique();

	const record = {
		householdId: message.householdId,
		sourceId: message.sourceId,
		messageId: message._id,
		status: verification.status,
		subject: message.subject,
		fromAddress: message.fromAddress,
		confirmationUrl: verification.confirmationUrl,
		confirmationCode: verification.confirmationCode,
		parseFailureReason: verification.parseFailureReason,
		receivedAt: message.receivedAt,
		detectedAt: Date.now(),
		parseVersion: GMAIL_FORWARDING_VERIFICATION_PARSE_VERSION,
	} as const;

	if (existing) {
		await ctx.db.patch(existing._id, record);
		return existing._id;
	}

	return await ctx.db.insert("gmailForwardingVerifications", record);
}

export const onMessageIngested = internalMutation({
	args: { messageId: v.id("messages") },
	returns: v.null(),
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) {
			return null;
		}

		const source = await ctx.db.get(message.sourceId);
		const verification =
			source?.kind === "forwardingEmail"
				? extractGmailForwardingVerification(message)
				: null;
		if (verification) {
			await upsertGmailForwardingVerificationRecord(ctx, message, verification);
			await ctx.db.patch(message._id, {
				status: "archived",
				processedAt: Date.now(),
			});
			return null;
		}

		const nowTs = Date.now();
		// Preview extractions are funded by the household's preview attempt
		// counter (tryReservePreviewExtraction, max 3), not the plan's numeric
		// email cap — a "none"-plan household has an email cap of 0, which would
		// flip the proof-before-paywall email straight to "capped".
		if (message.previewExtraction) {
			await ctx.scheduler.runAfter(
				0,
				message.hasAttachments
					? internal.attachment_actions.processMessageAttachments
					: internal.ingestion_actions.processMessageExtraction,
				{ messageId: args.messageId },
			);
			return null;
		}
		const reservation = await ctx.runMutation(
			internal.email_usage.reserveEmailProcessingCapacity,
			{
				messageId: args.messageId,
				householdId: message.householdId,
				nowTs,
			},
		);
		if (!reservation.reserved) {
			// The household hit its numeric email cap for the period. Stamp the
			// period so it can be counted and surfaced (the silent-drop is the
			// worst trust outcome); the entitlement-block path leaves usagePeriod
			// unset so the two cases stay distinguishable.
			await ctx.db.patch(message._id, {
				status: "capped",
				usagePeriod: reservation.period,
				processedAt: nowTs,
			});
			return null;
		}

		await ctx.scheduler.runAfter(
			0,
			message.hasAttachments
				? internal.attachment_actions.processMessageAttachments
				: internal.ingestion_actions.processMessageExtraction,
			{ messageId: args.messageId },
		);
		return null;
	},
});

export const scheduleMessageExtraction = internalMutation({
	args: { messageId: v.id("messages") },
	returns: v.null(),
	handler: async (ctx, args) => {
		await ctx.scheduler.runAfter(
			0,
			internal.ingestion_actions.processMessageExtraction,
			{ messageId: args.messageId },
		);
		return null;
	},
});

export const markMessageBillingBlocked = internalMutation({
	args: { messageId: v.id("messages"), nowTs: v.number() },
	returns: v.null(),
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) return null;
		if (message.status === "processed" || message.status === "archived") {
			return null;
		}
		await ctx.runMutation(
			internal.email_usage.releaseEmailProcessingReservation,
			{
				messageId: args.messageId,
				nowTs: args.nowTs,
			},
		);
		await ctx.db.patch(message._id, {
			status: "capped",
			processedAt: args.nowTs,
		});
		return null;
	},
});

// Drains the backlog of stored-but-unprocessed ("withheld") emails after a
// household becomes able to process email (e.g. starts a trial or subscribes).
// Each message is flipped back to "received" so the UI shows normal processing,
// then run through the standard pipeline via onMessageIngested. Extraction-run
// dedup makes this safe to run more than once, and onMessageIngested re-applies
// the household's numeric cap (flipping overflow to "capped" rather than
// over-charging). Scheduled from the billing activation path.
export const reingestWithheldForHousehold = internalMutation({
	args: { householdId: v.id("households") },
	returns: v.object({ reingested: v.number() }),
	handler: async (ctx, args) => {
		const withheld = await ctx.db
			.query("messages")
			.withIndex("by_householdId_and_status", (q) =>
				q.eq("householdId", args.householdId).eq("status", "withheld"),
			)
			.collect();
		for (const message of withheld) {
			await ctx.db.patch(message._id, { status: "received" });
			await ctx.scheduler.runAfter(0, internal.ingestion.onMessageIngested, {
				messageId: message._id,
			});
		}
		return { reingested: withheld.length };
	},
});

export const getMessageForExtraction = internalQuery({
	args: { messageId: v.id("messages") },
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) return null;

		const household = await ctx.db.get(message.householdId);
		const attachmentTextBlocks = await ctx.db
			.query("messageAttachmentExtractions")
			.withIndex("by_messageId", (q) => q.eq("messageId", message._id))
			.collect();
		// Zero kids configured → empty list → the kid section is omitted from the
		// extraction prompt entirely (no behavior change until a household opts in).
		const activeKids = await listActiveKidsForHousehold(
			ctx,
			message.householdId,
		);

		return {
			...message,
			sourceTimezone: household?.timezone,
			sourceDateFormatPreference:
				household?.dateFormatPreference ?? "day_month",
			householdKids: activeKids.map((kid) => ({
				kidId: kid._id,
				name: kid.name,
				aliases: kid.aliases ?? [],
			})),
			attachmentTextBlocks: attachmentTextBlocks
				.filter(
					(row) =>
						row.status === "completed" &&
						(Boolean(row.extractedText?.trim()) ||
							Boolean(row.summary?.trim())),
				)
				.map((row) => ({
					filename: row.filename,
					contentType: row.contentType,
					extractedText: row.extractedText,
					summary: row.summary,
				})),
		};
	},
});

export const getManualReprocessContext = internalQuery({
	args: { messageId: v.id("messages") },
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) return null;
		const membership = await requireHouseholdMember(ctx, message.householdId);
		const existingCandidates = await ctx.db
			.query("extractionCandidates")
			.withIndex("by_messageId", (q) => q.eq("messageId", message._id))
			.order("desc")
			.take(25);
		return {
			messageId: message._id,
			householdId: message.householdId,
			actorUserId: membership.userId,
			existingCandidates: existingCandidates.map((candidate) => ({
				itemType: candidate.itemType,
				title: candidate.title,
				summary: candidate.summary,
				location: candidate.location,
				dueAt: candidate.dueAt,
				startAt: candidate.startAt,
				endAt: candidate.endAt,
				allDay: candidate.allDay,
				evidenceText: candidate.evidenceText,
				status: candidate.status,
				sourceFingerprint: candidate.sourceFingerprint,
			})),
		};
	},
});

export const beginManualReprocessRun = internalMutation({
	args: {
		messageId: v.id("messages"),
		requestId: v.string(),
		guidance: v.optional(v.string()),
		guidanceHash: v.optional(v.string()),
		provider: v.string(),
		model: v.string(),
		promptVersion: v.string(),
		inputHash: v.string(),
		startedAt: v.number(),
	},
	returns: beginManualReprocessResult,
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) {
			return { status: "blocked" as const, reason: "not_eligible" as const };
		}
		const membership = await requireHouseholdMember(ctx, message.householdId);
		const requestId = args.requestId.trim();
		if (
			requestId.length === 0 ||
			requestId.length > MANUAL_REPROCESS_REQUEST_ID_MAX_LENGTH
		) {
			throw new ConvexError("Invalid reprocess request ID");
		}
		const guidance = args.guidance?.trim();
		if ((guidance?.length ?? 0) > MANUAL_REPROCESS_GUIDANCE_MAX_LENGTH) {
			throw new ConvexError("Reprocess guidance is too long");
		}
		if (guidance && !args.guidanceHash) {
			throw new ConvexError("Reprocess guidance hash is required");
		}

		const existingRequest = await ctx.db
			.query("messageExtractionRuns")
			.withIndex("by_messageId_and_actorUserId_and_requestId", (q) =>
				q
					.eq("messageId", args.messageId)
					.eq("actorUserId", membership.userId)
					.eq("requestId", requestId),
			)
			.unique();
		if (existingRequest) {
			if (existingRequest.guidanceHash !== args.guidanceHash) {
				throw new ConvexError("Reprocess request ID reused with new guidance");
			}
			if (existingRequest.status === "running") {
				if (
					args.startedAt - existingRequest.startedAt >=
					EXTRACTION_RUN_STALE_AFTER_MS
				) {
					await ctx.db.patch(existingRequest._id, {
						status: "failed",
						failureCode: "stale_timeout",
						errorMessage: "Extraction run exceeded the stale timeout",
						finishedAt: args.startedAt,
					});
					await ctx.runMutation(
						internal.email_usage.releaseEmailProcessingReservation,
						{ messageId: args.messageId, nowTs: args.startedAt },
					);
					return {
						status: "failed" as const,
						runId: existingRequest._id,
						failureCode: "stale_timeout" as const,
					};
				}
				return {
					status: "already_processing" as const,
					runId: existingRequest._id,
				};
			}
			if (existingRequest.status === "failed") {
				return {
					status: "failed" as const,
					runId: existingRequest._id,
					failureCode: existingRequest.failureCode ?? "provider_failed",
				};
			}
			const candidates = await ctx.db
				.query("extractionCandidates")
				.withIndex("by_runId", (q) => q.eq("runId", existingRequest._id))
				.take(25);
			return {
				status: "completed" as const,
				runId: existingRequest._id,
				candidateIds: candidates.map((candidate) => candidate._id),
			};
		}

		let recoveredStaleAutomaticRun = false;
		const runningRuns = await ctx.db
			.query("messageExtractionRuns")
			.withIndex("by_messageId_and_status_and_startedAt", (q) =>
				q.eq("messageId", args.messageId).eq("status", "running"),
			)
			.order("desc")
			.take(5);
		for (const runningRun of runningRuns) {
			if (
				args.startedAt - runningRun.startedAt <
				EXTRACTION_RUN_STALE_AFTER_MS
			) {
				return {
					status: "already_processing" as const,
					runId: runningRun._id,
				};
			}
			await ctx.db.patch(runningRun._id, {
				status: "failed",
				failureCode: "stale_timeout",
				errorMessage: "Extraction run exceeded the stale timeout",
				finishedAt: args.startedAt,
			});
			if (runningRun.trigger === undefined) recoveredStaleAutomaticRun = true;
		}
		if (runningRuns.length > 0) {
			await ctx.runMutation(
				internal.email_usage.releaseEmailProcessingReservation,
				{ messageId: args.messageId, nowTs: args.startedAt },
			);
		}
		if (message.status === "received" && recoveredStaleAutomaticRun) {
			await ctx.db.patch(message._id, { status: "error" });
		}

		const isNormallyEligible =
			message.status === "processed" ||
			message.status === "needsReview" ||
			message.status === "error" ||
			message.status === "capped";
		if (
			!isNormallyEligible &&
			!(message.status === "received" && recoveredStaleAutomaticRun)
		) {
			return { status: "blocked" as const, reason: "not_eligible" as const };
		}

		const recentRuns = await ctx.db
			.query("messageExtractionRuns")
			.withIndex("by_messageId_and_trigger_and_startedAt", (q) =>
				q
					.eq("messageId", args.messageId)
					.eq("trigger", "manualReprocess")
					.gte("startedAt", args.startedAt - MANUAL_REPROCESS_LIMIT_WINDOW_MS),
			)
			.take(MANUAL_REPROCESS_LIMIT);
		if (recentRuns.length >= MANUAL_REPROCESS_LIMIT) {
			const oldestRecentRun = recentRuns[0];
			if (!oldestRecentRun) {
				throw new ConvexError("Failed to resolve reprocess rate limit");
			}
			return {
				status: "rate_limited" as const,
				retryAt: oldestRecentRun.startedAt + MANUAL_REPROCESS_LIMIT_WINDOW_MS,
			};
		}

		const access = await getHouseholdBillingAccess(
			ctx,
			message.householdId,
			args.startedAt,
		);
		if (access.enforced && !access.canProcessLlm) {
			return {
				status: "blocked" as const,
				reason: "billing_required" as const,
			};
		}
		const reservation = await ctx.runMutation(
			internal.email_usage.reserveEmailProcessingCapacity,
			{
				messageId: args.messageId,
				householdId: message.householdId,
				nowTs: args.startedAt,
			},
		);
		if (!reservation.reserved) {
			return { status: "blocked" as const, reason: "email_cap" as const };
		}

		const baseRun = (
			await ctx.db
				.query("messageExtractionRuns")
				.withIndex("by_messageId", (q) => q.eq("messageId", args.messageId))
				.order("desc")
				.take(1)
		)[0];
		const requestFlagId = guidance
			? await ctx.db.insert("extractionFlags", {
					householdId: message.householdId,
					messageId: message._id,
					runId: baseRun?._id,
					actorUserId: membership.userId,
					category: "manual_reprocess",
					comment: guidance,
					createdAt: args.startedAt,
				})
			: undefined;

		const runId = await ctx.db.insert("messageExtractionRuns", {
			messageId: message._id,
			householdId: message.householdId,
			sourceId: message.sourceId,
			trigger: "manualReprocess",
			actorUserId: membership.userId,
			requestId,
			baseRunId: baseRun?._id,
			guidanceHash: args.guidanceHash,
			requestFlagId,
			provider: args.provider,
			model: args.model,
			promptVersion: args.promptVersion,
			inputHash: args.inputHash,
			status: "running",
			startedAt: args.startedAt,
			candidateCount: 0,
		});
		return { status: "started" as const, runId };
	},
});

export const updateManualReprocessInputHash = internalMutation({
	args: {
		runId: v.id("messageExtractionRuns"),
		inputHash: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const run = await ctx.db.get(args.runId);
		if (!run || run.trigger !== "manualReprocess") {
			throw new ConvexError("Manual reprocess run not found");
		}
		if (run.status !== "running") return null;
		await ctx.db.patch(run._id, { inputHash: args.inputHash });
		return null;
	},
});

export const getExistingRunForInput = internalQuery({
	args: {
		messageId: v.id("messages"),
		provider: v.string(),
		model: v.string(),
		promptVersion: v.string(),
		inputHash: v.string(),
	},
	handler: async (ctx, args) => {
		const runs = await ctx.db
			.query("messageExtractionRuns")
			.withIndex("by_messageId", (q) => q.eq("messageId", args.messageId))
			.order("desc")
			.take(20);

		return (
			runs.find(
				(run) =>
					run.provider === args.provider &&
					run.model === args.model &&
					run.promptVersion === args.promptVersion &&
					run.inputHash === args.inputHash &&
					(run.status === "running" || run.status === "completed"),
			) ?? null
		);
	},
});

export const startExtractionRun = internalMutation({
	args: {
		messageId: v.id("messages"),
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		provider: v.string(),
		model: v.string(),
		promptVersion: v.string(),
		inputHash: v.string(),
		startedAt: v.number(),
	},
	returns: startExtractionRunResult,
	handler: async (ctx, args) => {
		const runningRuns = await ctx.db
			.query("messageExtractionRuns")
			.withIndex("by_messageId_and_status_and_startedAt", (q) =>
				q.eq("messageId", args.messageId).eq("status", "running"),
			)
			.order("desc")
			.take(5);
		for (const runningRun of runningRuns) {
			if (
				args.startedAt - runningRun.startedAt <
				EXTRACTION_RUN_STALE_AFTER_MS
			) {
				return { status: "existing" as const, runId: runningRun._id };
			}
			await ctx.db.patch(runningRun._id, {
				status: "failed",
				failureCode: "stale_timeout",
				errorMessage: "Extraction run exceeded the stale timeout",
				finishedAt: args.startedAt,
			});
		}

		const runId = await ctx.db.insert("messageExtractionRuns", {
			messageId: args.messageId,
			householdId: args.householdId,
			sourceId: args.sourceId,
			provider: args.provider,
			model: args.model,
			promptVersion: args.promptVersion,
			inputHash: args.inputHash,
			status: "running",
			startedAt: args.startedAt,
			candidateCount: 0,
		});
		return { status: "started" as const, runId };
	},
});

export const completeExtractionRun = internalMutation({
	args: {
		runId: v.id("messageExtractionRuns"),
		messageId: v.id("messages"),
		candidates: v.array(persistedCandidateValidator),
		noExtractionReason: v.optional(noExtractionReason),
		finishedAt: v.number(),
	},
	returns: v.object({
		candidateIds: v.array(v.id("extractionCandidates")),
	}),
	handler: async (ctx, args) => {
		const run = await ctx.db.get(args.runId);
		if (!run) throw new ConvexError("Extraction run not found");
		if (run.messageId !== args.messageId) {
			throw new ConvexError("Extraction run message mismatch");
		}
		if (run.status !== "running") {
			const existingCandidates = await ctx.db
				.query("extractionCandidates")
				.withIndex("by_runId", (q) => q.eq("runId", run._id))
				.take(25);
			return {
				candidateIds: existingCandidates.map((candidate) => candidate._id),
			};
		}
		const message = await ctx.db.get(args.messageId);
		if (!message) throw new ConvexError("Message not found");

		const candidateIds: Id<"extractionCandidates">[] = [];
		const candidateTitles: string[] = [];
		let insertedRequiresReview = false;
		for (const candidate of args.candidates) {
			const existingCandidate = await ctx.db
				.query("extractionCandidates")
				.withIndex("by_messageId_and_sourceFingerprint", (q) =>
					q
						.eq("messageId", args.messageId)
						.eq("sourceFingerprint", candidate.sourceFingerprint),
				)
				.first();
			if (existingCandidate) continue;
			const candidateId = await ctx.db.insert("extractionCandidates", {
				householdId: run.householdId,
				sourceId: run.sourceId,
				messageId: run.messageId,
				runId: run._id,
				status: "pendingReview",
				actionability: normalizeActionability(candidate.actionability),
				itemType: candidate.itemType,
				title: candidate.title,
				summary: candidate.summary,
				location: candidate.location,
				dueAt: candidate.dueAt,
				startAt: candidate.startAt,
				endAt: candidate.endAt,
				allDay: candidate.allDay,
				confidenceScore: candidate.confidenceScore,
				requiresReview: candidate.requiresReview,
				evidenceText: candidate.evidenceText,
				evidenceSource: candidate.evidenceSource,
				attachmentFilename: candidate.attachmentFilename,
				kidId: candidate.kidId,
				sourceFingerprint: candidate.sourceFingerprint,
				createdAt: args.finishedAt,
				updatedAt: args.finishedAt,
			});
			candidateIds.push(candidateId);
			candidateTitles.push(candidate.title);
			if (candidate.requiresReview) insertedRequiresReview = true;
		}

		await ctx.db.patch(run._id, {
			status: "completed",
			finishedAt: args.finishedAt,
			candidateCount: candidateIds.length,
			noExtractionReason: args.noExtractionReason,
			errorMessage: undefined,
			failureCode: undefined,
		});

		const nextStatus: Doc<"messages">["status"] =
			message.status === "needsReview" || insertedRequiresReview
				? "needsReview"
				: "processed";
		await ctx.runMutation(internal.email_usage.completeEmailProcessingUsage, {
			messageId: args.messageId,
			nowTs: args.finishedAt,
		});
		await ctx.db.patch(args.messageId, {
			status: nextStatus,
			processedAt: args.finishedAt,
		});
		if (candidateIds.length > 0) {
			await safeRecordBillingMetricEventForMutation(ctx, {
				householdId: run.householdId,
				name: "first_useful_email_processed",
				source: "convex",
				idempotencyKey: `first_useful_email_processed:${run.householdId}`,
				createdAt: args.finishedAt,
				metadata: { candidateCount: candidateIds.length },
			});
			const household = await ctx.db.get(run.householdId);
			if (household && run.trigger !== "manualReprocess") {
				await ctx.runMutation(internal.notifications.enqueue, {
					type: "ingestionReceipt",
					idempotencyKey: `ingestionReceipt:${run.householdId}:${household.createdBy}:${run._id}`,
					householdId: run.householdId,
					userId: household.createdBy,
					messageId: args.messageId,
					metadata: {
						householdName: household.name,
						candidateIds,
						candidateTitles,
						messageSubjects: message.subject ? [message.subject] : [],
						totalCount: candidateIds.length,
					},
				});
				await ctx.runMutation(internal.notifications.flushEmailQueue, {
					limit: 5,
				});
			}
		}
		if (message.previewExtraction) {
			const household = await ctx.db.get(run.householdId);
			if (candidateIds.length > 0) {
				await ctx.db.patch(run.householdId, {
					previewExtractionSucceededAt: args.finishedAt,
				});
			} else if (household && run.trigger !== "manualReprocess") {
				await ctx.runMutation(internal.notifications.enqueue, {
					type: "previewReceipt",
					idempotencyKey: `previewReceipt:${run.householdId}:${run._id}`,
					householdId: run.householdId,
					userId: household.createdBy,
					messageId: args.messageId,
					metadata: {
						householdName: household.name,
						messageSubjects: message.subject ? [message.subject] : [],
						outcome: "noCandidates",
					},
				});
				await ctx.runMutation(internal.notifications.flushEmailQueue, {
					limit: 5,
				});
			}
		}
		return { candidateIds };
	},
});

export const failExtractionRun = internalMutation({
	args: {
		runId: v.id("messageExtractionRuns"),
		messageId: v.id("messages"),
		errorMessage: v.string(),
		failureCode: v.optional(manualReprocessFailureCode),
		finishedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const run = await ctx.db.get(args.runId);
		if (!run) throw new ConvexError("Extraction run not found");
		if (run.messageId !== args.messageId) {
			throw new ConvexError("Extraction run message mismatch");
		}
		if (run.status !== "running") return null;

		await ctx.db.patch(run._id, {
			status: "failed",
			errorMessage: args.errorMessage,
			failureCode: args.failureCode,
			finishedAt: args.finishedAt,
		});
		await ctx.runMutation(
			internal.email_usage.releaseEmailProcessingReservation,
			{
				messageId: args.messageId,
				nowTs: args.finishedAt,
			},
		);
		if (run.trigger !== "manualReprocess") {
			await ctx.db.patch(args.messageId, {
				status: "error",
			});
		}
		const message = await ctx.db.get(args.messageId);
		if (message?.previewExtraction && run.trigger !== "manualReprocess") {
			const household = await ctx.db.get(run.householdId);
			if (household) {
				await ctx.runMutation(internal.notifications.enqueue, {
					type: "previewReceipt",
					idempotencyKey: `previewReceipt:${run.householdId}:${run._id}`,
					householdId: run.householdId,
					userId: household.createdBy,
					messageId: args.messageId,
					metadata: {
						householdName: household.name,
						messageSubjects: message.subject ? [message.subject] : [],
						outcome: "failed",
					},
				});
				await ctx.runMutation(internal.notifications.flushEmailQueue, {
					limit: 5,
				});
			}
		}
		return null;
	},
});

export const listCandidatesByHousehold = query({
	args: {
		householdId: v.id("households"),
		limit: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const candidates = await listPendingReviewCandidatesByHousehold(
			ctx,
			args.householdId,
			args.limit ?? 50,
		);
		const messagesById = await getCandidateMessagesById(ctx, candidates);
		return candidates.map((candidate) =>
			serializeReviewCandidateForApp(
				candidate,
				messagesById.get(candidate.messageId) ?? null,
			),
		);
	},
});

export const getMessageForReview = query({
	args: {
		messageId: v.id("messages"),
	},
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) return null;
		await requireHouseholdMember(ctx, message.householdId);

		const candidates = await ctx.db
			.query("extractionCandidates")
			.withIndex("by_messageId", (q) => q.eq("messageId", args.messageId))
			.collect();
		const promotedItemByCandidateId = await getPromotedItemByCandidateId(
			ctx,
			args.messageId,
			candidates,
		);
		const latestExtractionRun = (
			await ctx.db
				.query("messageExtractionRuns")
				.withIndex("by_messageId", (q) => q.eq("messageId", args.messageId))
				.order("desc")
				.take(1)
		)[0];

		const messageFlags = await ctx.db
			.query("extractionFlags")
			.withIndex("by_messageId", (q) => q.eq("messageId", args.messageId))
			.collect();
		const missedFeedbackSubmitted = messageFlags.some(
			(flag) =>
				flag.candidateId === undefined &&
				(latestExtractionRun
					? flag.runId === latestExtractionRun._id
					: flag.runId === undefined),
		);

		return {
			_id: message._id,
			_creationTime: message._creationTime,
			householdId: message.householdId,
			subject: message.subject,
			fromName: message.fromName,
			fromAddress: message.fromAddress,
			replyToAddress: message.replyToAddress,
			toAddresses: message.toAddresses,
			ccAddresses: message.ccAddresses,
			snippet: message.snippet,
			normalizedText: message.normalizedText,
			normalizedHtml: message.normalizedHtml,
			contentTruncated: message.contentTruncated,
			hasAttachments: message.hasAttachments,
			attachmentCount: message.attachmentCount,
			attachmentDescriptors: message.attachmentDescriptors?.map(
				(descriptor) => ({
					filename: descriptor.filename,
					contentType: descriptor.contentType,
				}),
			),
			sentAt: message.sentAt,
			receivedAt: message.receivedAt,
			processedAt: message.processedAt,
			status: message.status,
			extractionRun: summarizeExtractionRun(latestExtractionRun),
			isExtractionProcessing: isExtractionProcessing(
				message,
				latestExtractionRun,
			),
			missedExtractionFeedbackSubmitted: missedFeedbackSubmitted,
			candidates: candidates.map((candidate) => {
				const promotedItem =
					candidate.status === "promoted"
						? (promotedItemByCandidateId.get(candidate._id) ?? null)
						: null;
				return {
					_id: candidate._id,
					status: candidate.status,
					itemType: candidate.itemType,
					actionability: normalizeActionability(candidate.actionability),
					title: candidate.title,
					summary: candidate.summary,
					location: candidate.location,
					evidenceText: candidate.evidenceText,
					evidenceSource: candidate.evidenceSource,
					attachmentFilename: candidate.attachmentFilename,
					confidenceScore: candidate.confidenceScore,
					requiresReview: candidate.requiresReview,
					kidId: candidate.kidId,
					dueAt: candidate.dueAt,
					startAt: candidate.startAt,
					endAt: candidate.endAt,
					allDay: candidate.allDay,
					promotedItemId: promotedItem?._id ?? null,
					promotedItem: promotedItem
						? {
								_id: promotedItem._id,
								status: promotedItem.status,
								itemType: promotedItem.type,
								actionability: normalizeActionability(
									promotedItem.actionability,
								),
								title: promotedItem.title,
								summary: promotedItem.summary,
								location: promotedItem.location,
								kidId: promotedItem.kidId,
								dueAt: promotedItem.dueAt,
								startAt: promotedItem.startAt,
								endAt: promotedItem.endAt,
								allDay: promotedItem.allDay,
								updatedAt: promotedItem.updatedAt,
							}
						: null,
					updatedAt: candidate.updatedAt,
					message: {
						_id: message._id,
						subject: message.subject,
						fromName: message.fromName,
						fromAddress: message.fromAddress,
						receivedAt: message.receivedAt,
						snippet: message.snippet,
					},
				};
			}),
		};
	},
});

export const listMessagesByHousehold = query({
	args: {
		householdId: v.id("households"),
		paginationOpts: paginationOptsValidator,
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const page = await ctx.db
			.query("messages")
			.withIndex("by_householdId_and_receivedAt", (q) =>
				q.eq("householdId", args.householdId),
			)
			.order("desc")
			.paginate(args.paginationOpts);

		const rows = await Promise.all(
			page.page.map(async (message) => {
				const candidates = await ctx.db
					.query("extractionCandidates")
					.withIndex("by_messageId", (q) => q.eq("messageId", message._id))
					.collect();

				let pendingReview = 0;
				let promoted = 0;
				let dismissed = 0;
				for (const candidate of candidates) {
					if (candidate.status === "pendingReview") pendingReview += 1;
					else if (candidate.status === "promoted") promoted += 1;
					else if (candidate.status === "dismissed") dismissed += 1;
				}

				const latestExtractionRun = (
					await ctx.db
						.query("messageExtractionRuns")
						.withIndex("by_messageId", (q) => q.eq("messageId", message._id))
						.order("desc")
						.take(1)
				)[0];

				return {
					_id: message._id,
					status: message.status,
					subject: message.subject,
					fromName: message.fromName,
					fromAddress: message.fromAddress,
					snippet: message.snippet,
					receivedAt: message.receivedAt,
					hasAttachments: message.hasAttachments,
					attachmentCount: message.attachmentCount,
					extractionRun: summarizeExtractionRun(latestExtractionRun),
					isExtractionProcessing: isExtractionProcessing(
						message,
						latestExtractionRun,
					),
					candidateCounts: {
						pendingReview,
						promoted,
						dismissed,
					},
				};
			}),
		);

		return {
			page: rows,
			isDone: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});

// Count of stored-but-unprocessed ("withheld") emails for a household, powering
// the read-only banner hook ("N emails are waiting"). Bounded scan — the count
// is only used to display "N" (capped at 99+ by the UI), so we don't need an
// exact value beyond the cap.
export const WITHHELD_COUNT_DISPLAY_CAP = 99;

export const getWithheldEmailCount = query({
	args: { householdId: v.id("households") },
	returns: v.number(),
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const withheld = await ctx.db
			.query("messages")
			.withIndex("by_householdId_and_status", (q) =>
				q.eq("householdId", args.householdId).eq("status", "withheld"),
			)
			.take(WITHHELD_COUNT_DISPLAY_CAP + 1);
		return withheld.length;
	},
});

export const approveCandidate = mutation({
	args: {
		candidateId: v.id("extractionCandidates"),
	},
	handler: async (ctx, args) => {
		const candidate = await ctx.db.get(args.candidateId);
		if (!candidate) throw new ConvexError("Candidate not found");
		if (candidate.status !== "pendingReview") {
			throw new ConvexError("Candidate is not pending review");
		}

		await requireHouseholdMember(ctx, candidate.householdId);

		const now = Date.now();
		const { itemId } = await applyCreateItem(ctx, {
			householdId: candidate.householdId,
			sourceId: candidate.sourceId,
			messageId: candidate.messageId,
			origin: "ai",
			createdVia: "emailExtraction",
			fields: {
				actionability: normalizeActionability(candidate.actionability),
				type: candidate.itemType,
				title: candidate.title,
				summary: candidate.summary ?? null,
				location: candidate.location ?? null,
				kidId: candidate.kidId ?? null,
				dueAt: candidate.dueAt ?? null,
				startAt: candidate.startAt ?? null,
				endAt: candidate.endAt ?? null,
				allDay: candidate.allDay ?? null,
			},
			evidenceText: candidate.evidenceText,
			confidenceScore: candidate.confidenceScore,
			eventType: "extracted",
			eventSummary: "Approved from email extraction candidate",
			eventData: { createdVia: "emailExtraction" },
			now,
		});

		await ctx.db.patch(args.candidateId, {
			status: "promoted",
			updatedAt: now,
		});
		await safeRecordBillingMetricEventForMutation(ctx, {
			householdId: candidate.householdId,
			name: "first_suggestion_accepted",
			source: "convex",
			idempotencyKey: `first_suggestion_accepted:${candidate.householdId}`,
			createdAt: now,
			metadata: { itemType: candidate.itemType },
		});

		return { itemId, candidateId: args.candidateId };
	},
});

export const updateCandidate = mutation({
	args: {
		candidateId: v.id("extractionCandidates"),
		...editableCandidateFields,
		// Optional and additive: omitting kidId leaves the stored tag unchanged,
		// so app versions that predate kid tags can't clear it on edit.
		kidId: v.optional(v.union(v.id("kids"), v.null())),
	},
	handler: async (ctx, args) => {
		const candidate = await ctx.db.get(args.candidateId);
		if (!candidate) throw new ConvexError("Candidate not found");
		if (candidate.status !== "pendingReview") {
			throw new ConvexError("Candidate is not pending review");
		}

		await requireHouseholdMember(ctx, candidate.householdId);
		await requireHouseholdPlanningWriteAccess(ctx, candidate.householdId);
		await requireKidInHousehold(ctx, candidate.householdId, args.kidId);

		const patch = normalizeEditableCandidatePatch(args);
		if (!patch.title) throw new ConvexError("Title is required");
		validateEditablePlanningRecordTiming(patch);

		await ctx.db.patch(args.candidateId, {
			...patch,
			...(args.kidId === undefined ? {} : { kidId: args.kidId ?? undefined }),
			updatedAt: Date.now(),
		});

		return { candidateId: args.candidateId };
	},
});

// Pre-approval kid correction from the inbox chip — the main trust-building
// loop for auto-tagging. Kept separate from updateCandidate so the picker can
// change just the kid without resending the full editable record.
export const setCandidateKid = mutation({
	args: {
		candidateId: v.id("extractionCandidates"),
		kidId: v.union(v.id("kids"), v.null()),
	},
	handler: async (ctx, args) => {
		const candidate = await ctx.db.get(args.candidateId);
		if (!candidate) throw new ConvexError("Candidate not found");
		if (candidate.status !== "pendingReview") {
			throw new ConvexError("Candidate is not pending review");
		}

		await requireHouseholdMember(ctx, candidate.householdId);
		await requireHouseholdPlanningWriteAccess(ctx, candidate.householdId);
		await requireKidInHousehold(ctx, candidate.householdId, args.kidId);

		await ctx.db.patch(args.candidateId, {
			kidId: args.kidId ?? undefined,
			updatedAt: Date.now(),
		});

		return { candidateId: args.candidateId };
	},
});

export const dismissCandidate = mutation({
	args: {
		candidateId: v.id("extractionCandidates"),
	},
	handler: async (ctx, args) => {
		const candidate = await ctx.db.get(args.candidateId);
		if (!candidate) throw new ConvexError("Candidate not found");
		if (candidate.status !== "pendingReview") {
			throw new ConvexError("Candidate is not pending review");
		}

		await requireHouseholdMember(ctx, candidate.householdId);
		await requireHouseholdPlanningWriteAccess(ctx, candidate.householdId);

		await ctx.db.patch(args.candidateId, {
			status: "dismissed",
			updatedAt: Date.now(),
		});

		return { candidateId: args.candidateId };
	},
});

export const restoreCandidate = mutation({
	args: {
		candidateId: v.id("extractionCandidates"),
	},
	handler: async (ctx, args) => {
		const candidate = await ctx.db.get(args.candidateId);
		if (!candidate) throw new ConvexError("Candidate not found");
		if (candidate.status !== "dismissed") {
			throw new ConvexError("Candidate is not dismissed");
		}

		await requireHouseholdMember(ctx, candidate.householdId);
		await requireHouseholdPlanningWriteAccess(ctx, candidate.householdId);

		await ctx.db.patch(args.candidateId, {
			status: "pendingReview",
			updatedAt: Date.now(),
		});

		return { candidateId: args.candidateId };
	},
});

export const flagCandidate = mutation({
	args: {
		candidateId: v.id("extractionCandidates"),
		category: v.optional(v.string()),
		comment: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const candidate = await ctx.db.get(args.candidateId);
		if (!candidate) throw new ConvexError("Candidate not found");
		if (candidate.status !== "pendingReview") {
			throw new ConvexError("Candidate is not pending review");
		}

		await requireHouseholdMember(ctx, candidate.householdId);
		await requireHouseholdPlanningWriteAccess(ctx, candidate.householdId);

		const flagId = await ctx.db.insert("extractionFlags", {
			householdId: candidate.householdId,
			candidateId: args.candidateId,
			messageId: candidate.messageId,
			runId: candidate.runId,
			category: args.category,
			comment: args.comment,
			createdAt: Date.now(),
		});

		await ctx.db.patch(args.candidateId, {
			status: "dismissed",
			updatedAt: Date.now(),
		});

		return { candidateId: args.candidateId, flagId };
	},
});

export const flagMissedExtraction = mutation({
	args: {
		messageId: v.id("messages"),
		comment: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) throw new ConvexError("Message not found");
		await requireHouseholdMember(ctx, message.householdId);
		await requireHouseholdPlanningWriteAccess(ctx, message.householdId);

		const latestRun = (
			await ctx.db
				.query("messageExtractionRuns")
				.withIndex("by_messageId", (q) => q.eq("messageId", args.messageId))
				.order("desc")
				.take(1)
		)[0];

		const trimmedComment = args.comment?.trim();

		const existing = await ctx.db
			.query("extractionFlags")
			.withIndex("by_messageId", (q) => q.eq("messageId", args.messageId))
			.collect();
		const duplicate = existing.find(
			(flag) =>
				flag.candidateId === undefined &&
				(latestRun ? flag.runId === latestRun._id : flag.runId === undefined),
		);
		if (duplicate) {
			return { messageId: args.messageId, flagId: duplicate._id };
		}

		const flagId = await ctx.db.insert("extractionFlags", {
			householdId: message.householdId,
			messageId: args.messageId,
			runId: latestRun?._id,
			comment: trimmedComment ? trimmedComment : undefined,
			createdAt: Date.now(),
		});

		return { messageId: args.messageId, flagId };
	},
});
