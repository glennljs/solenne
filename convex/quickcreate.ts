import {
	buildCandidateFingerprint,
	buildInstructionExtractionPrompt,
	dedupeCandidates,
	getInstructionResponseSchema,
	INSTRUCTION_PROMPT_VERSION,
	mergeDependentPrepCandidates,
	parseInstructionResponse,
	resolveCandidateTiming,
} from "@solenne/email-extraction-core/shared";
import {
	epochToLocalDate,
	getLocalWeekday,
	parseRecurrenceText,
	type RecurrenceRuleArg,
} from "@solenne/recurrence";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { ActionCtx } from "./_generated/server";
import {
	action,
	env,
	internalAction,
	internalMutation,
	internalQuery,
} from "./_generated/server";
import {
	type AiUsageBlockReason,
	aiUsageBlockReasonValidator,
} from "./ai_usage";
import {
	getJsonChatProvider,
	isAbortError,
	JsonResponseParseError,
} from "./lib/ai_provider";
import { requireHouseholdMember } from "./lib/helpers";
import { recurrenceArgValidator } from "./lib/item_series_apply";
import { listActiveKidsForHousehold, resolveKidNameToKidId } from "./lib/kids";
import { captureAiGeneration } from "./lib/llm_analytics";

const DEFAULT_NL_MAX_INPUT_LENGTH = 2_000;
const DEFAULT_NL_MAX_DRAFTS = 10;
const HARD_MAX_INPUT_LENGTH = 12_000;

const editableOptionalString = v.union(v.string(), v.null());
const editableOptionalNumber = v.union(v.number(), v.null());
const editableOptionalBoolean = v.union(v.boolean(), v.null());
const editableOptionalUserId = v.union(v.id("users"), v.null());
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
const draftItemValidator = v.object({
	actionability: v.union(v.literal("action"), v.literal("fyi")),
	type: itemType,
	title: v.string(),
	summary: editableOptionalString,
	location: editableOptionalString,
	ownerUserId: v.optional(editableOptionalUserId),
	kidId: v.union(v.id("kids"), v.null()),
	dueAt: editableOptionalNumber,
	startAt: editableOptionalNumber,
	endAt: editableOptionalNumber,
	allDay: editableOptionalBoolean,
	// Optional so stored payloads that predate recurrence stay valid.
	recurrence: v.optional(v.union(recurrenceArgValidator, v.null())),
	confidenceScore: editableOptionalNumber,
	requiresReview: v.boolean(),
	ambiguousTimingText: editableOptionalString,
	evidenceText: editableOptionalString,
});
const meterValidator = v.object({
	period: v.string(),
	cap: v.union(v.literal("unlimited"), v.number()),
	completedUnits: v.number(),
	reservedUnits: v.number(),
	remainingUnits: v.union(v.literal("unlimited"), v.number()),
});

type QuickCreateErrorCode = "provider_failed" | "parse_failed" | "timeout";
type DateFormatPreference = "month_day" | "day_month";
type ParseContext = {
	actorUserId: Id<"users">;
	householdId: Id<"households">;
	timezone: string;
	dateFormatPreference: DateFormatPreference;
	activeMembers: AssignmentMember[];
	activeKids: HouseholdKid[];
};
type HouseholdKid = {
	kidId: Id<"kids">;
	name: string;
	aliases: string[];
};
type StartQuickCreateRunResult = {
	runId: Id<"quickCreateRuns">;
	opKey: string;
};
type Meter = {
	period: string;
	cap: "unlimited" | number;
	completedUnits: number;
	reservedUnits: number;
	remainingUnits: "unlimited" | number;
};
type ReserveResult = {
	reserved: boolean;
	reason?: AiUsageBlockReason;
	meter: Meter;
};
type DraftItem = {
	actionability: "action" | "fyi";
	type:
		| "task"
		| "event"
		| "deadline"
		| "payment"
		| "form"
		| "pickup"
		| "bring"
		| "other";
	title: string;
	summary: string | null;
	location: string | null;
	ownerUserId?: Id<"users"> | null;
	kidId: Id<"kids"> | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
	recurrence: RecurrenceRuleArg | null;
	confidenceScore: number | null;
	requiresReview: boolean;
	ambiguousTimingText: string | null;
	evidenceText: string | null;
};
type ParseResult =
	| {
			status: "ok";
			drafts: DraftItem[];
			needsClarification: string | null;
	  }
	| {
			status: "capped";
			meter: Meter;
			reason: AiUsageBlockReason;
	  }
	| {
			status: "error";
			code: QuickCreateErrorCode;
	  };
type AssignmentMember = {
	userId: Id<"users">;
	userName?: string;
	userEmail?: string;
	isCurrentUser: boolean;
};

function getPositiveIntEnv(raw: string | undefined, fallback: number): number {
	if (!raw) return fallback;
	const parsed = Number(raw);
	return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function getMaxInputLength(): number {
	return Math.min(
		getPositiveIntEnv(env.NL_MAX_INPUT_LENGTH, DEFAULT_NL_MAX_INPUT_LENGTH),
		HARD_MAX_INPUT_LENGTH,
	);
}

function getMaxDrafts(): number {
	return getPositiveIntEnv(env.NL_MAX_DRAFTS, DEFAULT_NL_MAX_DRAFTS);
}

function shouldLogRawResponse(): boolean {
	return env.NL_QUICKCREATE_LOG_RAW_RESPONSE === "true";
}

async function hashString(value: string): Promise<string> {
	const bytes = new TextEncoder().encode(value);
	const digest = await crypto.subtle.digest("SHA-256", bytes);
	return Array.from(new Uint8Array(digest))
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("");
}

function nullableString(value: string | undefined): string | null {
	return value ?? null;
}

function nullableNumber(value: number | undefined): number | null {
	return value ?? null;
}

function nullableBoolean(value: boolean | undefined): boolean | null {
	return value ?? null;
}

function getAmbiguousTimingText(candidate: {
	dueText?: string;
	startText?: string;
	endText?: string;
}) {
	return (
		[candidate.dueText, candidate.startText, candidate.endText]
			.filter((value): value is string => Boolean(value?.trim()))
			.join("; ") || null
	);
}

function normalizeAssignmentText(value: string): string {
	return value
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[’']/g, "'");
}

function normalizeAssignmentAlias(value: string): string | null {
	const normalized = normalizeAssignmentText(value)
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
	return normalized.length > 0 ? normalized : null;
}

function escapeRegex(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aliasRegexSource(alias: string): string {
	return alias.split(/\s+/).map(escapeRegex).join("[\\s._-]+");
}

function getAssignmentScopes(text: string): string[] {
	const pattern =
		/(?:^|[^a-z0-9])(?:for|assign(?:ed|ing)?\s+to|owner\s+is|assigned\s*:)\s+([^.!?;\n]{1,120})/gi;
	return [...text.matchAll(pattern)]
		.map((match) => match[1]?.trim())
		.filter((value): value is string => Boolean(value));
}

function getAssignmentAliases(member: AssignmentMember): string[] {
	const aliases = new Set<string>();
	const name = member.userName
		? normalizeAssignmentAlias(member.userName)
		: null;
	if (name) {
		aliases.add(name);
		const firstName = name.split(" ")[0];
		if (firstName && firstName.length >= 2) aliases.add(firstName);
	}
	if (member.isCurrentUser) {
		aliases.add("me");
		aliases.add("myself");
	}
	return [...aliases].sort((a, b) => b.length - a.length);
}

function hasAliasInAssignmentScope(scope: string, alias: string): boolean {
	const aliasSource = aliasRegexSource(alias);
	const pattern = new RegExp(`(?:^|[^a-z0-9])${aliasSource}(?=$|[^a-z0-9])`);
	return pattern.test(scope);
}

function resolveOwnerUserIdFromInstruction(
	text: string,
	members: AssignmentMember[],
): Id<"users"> | null {
	const defaultOwnerUserId = members.length === 1 ? members[0]!.userId : null;
	const normalizedText = normalizeAssignmentText(text);
	const assignmentScopes = getAssignmentScopes(normalizedText);
	if (assignmentScopes.length === 0) return defaultOwnerUserId;
	const matchedUserIds = new Set<Id<"users">>();

	for (const member of members) {
		const aliases = getAssignmentAliases(member);
		if (
			aliases.some((alias) =>
				assignmentScopes.some((scope) =>
					hasAliasInAssignmentScope(scope, alias),
				),
			)
		) {
			matchedUserIds.add(member.userId);
		}
	}

	if (matchedUserIds.size !== 1) return defaultOwnerUserId;
	const [ownerUserId] = matchedUserIds;
	return ownerUserId ?? null;
}

export const getParseContext = internalQuery({
	args: {
		householdId: v.id("households"),
	},
	returns: v.object({
		actorUserId: v.id("users"),
		householdId: v.id("households"),
		timezone: v.string(),
		dateFormatPreference: v.union(
			v.literal("month_day"),
			v.literal("day_month"),
		),
		activeMembers: v.array(
			v.object({
				userId: v.id("users"),
				userName: v.optional(v.string()),
				userEmail: v.optional(v.string()),
				isCurrentUser: v.boolean(),
			}),
		),
		activeKids: v.array(
			v.object({
				kidId: v.id("kids"),
				name: v.string(),
				aliases: v.array(v.string()),
			}),
		),
	}),
	handler: async (ctx, args) => {
		const membership = await requireHouseholdMember(ctx, args.householdId);
		const household = await ctx.db.get(args.householdId);
		if (!household) throw new ConvexError("Household not found");
		const activeMembers = await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId_and_status", (q) =>
				q.eq("householdId", args.householdId).eq("status", "active"),
			)
			.take(100);
		const activeKids = await listActiveKidsForHousehold(ctx, args.householdId);
		return {
			actorUserId: membership.userId,
			householdId: args.householdId,
			timezone: household.timezone,
			dateFormatPreference: household.dateFormatPreference ?? "day_month",
			activeMembers: activeMembers.map((member) => ({
				userId: member.userId,
				userName: member.userName,
				userEmail: member.userEmail,
				isCurrentUser: member.userId === membership.userId,
			})),
			activeKids: activeKids.map((kid) => ({
				kidId: kid._id,
				name: kid.name,
				aliases: kid.aliases ?? [],
			})),
		};
	},
});

export const startQuickCreateRun = internalMutation({
	args: {
		householdId: v.id("households"),
		actorUserId: v.id("users"),
		requestId: v.string(),
		provider: v.string(),
		model: v.string(),
		promptVersion: v.string(),
		inputHash: v.string(),
		startedAt: v.number(),
	},
	returns: v.object({
		runId: v.id("quickCreateRuns"),
		opKey: v.string(),
	}),
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("quickCreateRuns")
			.withIndex("by_householdId_and_actorUserId_and_requestId", (q) =>
				q
					.eq("householdId", args.householdId)
					.eq("actorUserId", args.actorUserId)
					.eq("requestId", args.requestId),
			)
			.unique();
		if (existing) {
			if (existing.inputHash !== args.inputHash) {
				throw new ConvexError("Quick-create requestId reused with new input");
			}
			return {
				runId: existing._id,
				opKey: `nlCreate:${existing._id}`,
			};
		}

		const runId = await ctx.db.insert("quickCreateRuns", {
			householdId: args.householdId,
			actorUserId: args.actorUserId,
			requestId: args.requestId,
			provider: args.provider,
			model: args.model,
			promptVersion: args.promptVersion,
			inputHash: args.inputHash,
			status: "running",
			draftCount: 0,
			startedAt: args.startedAt,
		});
		return { runId, opKey: `nlCreate:${runId}` };
	},
});

export const completeQuickCreateRun = internalMutation({
	args: {
		runId: v.id("quickCreateRuns"),
		draftCount: v.number(),
		finishedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const run = await ctx.db.get(args.runId);
		if (!run) throw new ConvexError("Quick-create run not found");
		if (run.status === "completed") return null;
		await ctx.db.patch(run._id, {
			status: "completed",
			draftCount: args.draftCount,
			finishedAt: args.finishedAt,
			errorMessage: undefined,
		});
		return null;
	},
});

export const failQuickCreateRun = internalMutation({
	args: {
		runId: v.id("quickCreateRuns"),
		errorMessage: v.string(),
		finishedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const run = await ctx.db.get(args.runId);
		if (!run || run.status === "completed") return null;
		await ctx.db.patch(run._id, {
			status: "failed",
			errorMessage: args.errorMessage,
			finishedAt: args.finishedAt,
		});
		return null;
	},
});

const parseReturnsValidator = v.union(
	v.object({
		status: v.literal("ok"),
		drafts: v.array(draftItemValidator),
		needsClarification: editableOptionalString,
	}),
	v.object({
		status: v.literal("capped"),
		meter: meterValidator,
		reason: aiUsageBlockReasonValidator,
	}),
	v.object({
		status: v.literal("error"),
		code: v.union(
			v.literal("provider_failed"),
			v.literal("parse_failed"),
			v.literal("timeout"),
		),
	}),
);

// Core parse logic shared by the public, metered `parse` action and the
// unmetered `parseInternal` used by the assistant. When `meter` is false the
// caller is responsible for metering the work (e.g. the assistant's `chatTurn`
// unit already covers a create-from-text turn), so we skip the `nlCreate`
// reserve/complete/release to avoid double-counting against the cap.
async function executeParse(
	ctx: ActionCtx,
	args: {
		householdId: Id<"households">;
		text: string;
		requestId: string;
		meter: boolean;
	},
): Promise<ParseResult> {
	const text = args.text.trim();
	if (text.length === 0) {
		return {
			status: "ok",
			drafts: [],
			needsClarification: "What would you like to add?",
		};
	}
	if (text.length > getMaxInputLength()) {
		return { status: "error", code: "parse_failed" };
	}

	const parseContext: ParseContext = await ctx.runQuery(
		internal.quickcreate.getParseContext,
		{ householdId: args.householdId },
	);
	const provider = getJsonChatProvider();
	const startedAt = Date.now();
	const inputHash = await hashString(text);
	const run: StartQuickCreateRunResult = await ctx.runMutation(
		internal.quickcreate.startQuickCreateRun,
		{
			householdId: parseContext.householdId,
			actorUserId: parseContext.actorUserId,
			requestId: args.requestId,
			provider: provider.provider,
			model: provider.model,
			promptVersion: INSTRUCTION_PROMPT_VERSION,
			inputHash,
			startedAt,
		},
	);
	const { runId, opKey } = run;

	if (args.meter) {
		const reservation: ReserveResult = await ctx.runMutation(
			internal.ai_usage.reserve,
			{
				householdId: parseContext.householdId,
				kind: "nlCreate",
				units: 1,
				opKey,
				nowTs: startedAt,
			},
		);
		if (!reservation.reserved) {
			await ctx.runMutation(internal.quickcreate.failQuickCreateRun, {
				runId,
				errorMessage: "capped",
				finishedAt: Date.now(),
			});
			return {
				status: "capped",
				meter: reservation.meter,
				reason: reservation.reason ?? "usage_limit",
			};
		}
	}

	const fail = async (code: QuickCreateErrorCode): Promise<ParseResult> => {
		const finishedAt = Date.now();
		if (args.meter) {
			await ctx.runMutation(internal.ai_usage.release, {
				opKey,
				nowTs: finishedAt,
			});
		}
		await ctx.runMutation(internal.quickcreate.failQuickCreateRun, {
			runId,
			errorMessage: code,
			finishedAt,
		});
		return { status: "error" as const, code };
	};

	try {
		const providerResult = await provider.completeJson({
			systemPrompt:
				"You are a precise household instruction extraction system. Return a JSON object that matches the provided schema.",
			userPrompt: buildInstructionExtractionPrompt(text, {
				nowIso: new Date(startedAt).toISOString(),
				timezone: parseContext.timezone,
				dateFormatPreference: parseContext.dateFormatPreference,
				kids: parseContext.activeKids,
			}),
			responseSchema: getInstructionResponseSchema({
				includeKidName: parseContext.activeKids.length > 0,
			}),
			temperature: 0.1,
		});
		await captureAiGeneration({
			traceId: runId,
			spanName: "quickcreate_parse",
			distinctId: parseContext.actorUserId,
			householdId: parseContext.householdId,
			provider: provider.provider,
			model: provider.model,
			inputTokens: providerResult.usage?.inputTokens,
			outputTokens: providerResult.usage?.outputTokens,
			totalCostUsd: providerResult.usage?.totalCostUsd,
			httpStatus: providerResult.httpStatus,
			latencyMs: Date.now() - startedAt,
		});
		if (shouldLogRawResponse()) {
			console.log("[nl-create] raw llm response", {
				runId,
				provider: provider.provider,
				model: provider.model,
				rawText: providerResult.rawText,
			});
		}

		let parsed: ReturnType<typeof parseInstructionResponse>;
		try {
			parsed = parseInstructionResponse(providerResult.payload);
		} catch (error) {
			console.error("[nl-create] parse failed", {
				runId,
				errorMessage: error instanceof Error ? error.message : "parse_failed",
			});
			return await fail("parse_failed");
		}
		const mergedDrafts = mergeDependentPrepCandidates(parsed.drafts, {
			includeTaskPrep: true,
		});
		const deduped = dedupeCandidates(mergedDrafts, (candidate) =>
			buildCandidateFingerprint(candidate),
		).slice(0, getMaxDrafts());
		const ownerUserId = resolveOwnerUserIdFromInstruction(
			text,
			parseContext.activeMembers,
		);
		const drafts = deduped.map((candidate) => {
			const resolvedTiming = resolveCandidateTiming({
				itemType: candidate.itemType,
				dueText: candidate.dueText,
				startText: candidate.startText,
				endText: candidate.endText,
				allDayHint: candidate.allDayHint,
				sentAt: startedAt,
				receivedAt: startedAt,
				timezone: parseContext.timezone,
				dateFormatPreference: parseContext.dateFormatPreference,
				// Direct user instruction: resolve "next monday"/"this friday" rather
				// than flagging them for review the way email extraction does.
				trustRelativeDates: true,
			});
			const timingRequiresReview =
				resolvedTiming.requiresReviewOverride === true;
			// Deterministic server-side resolution of the LLM's verbatim
			// repetition phrase (mirrors the dueText → resolveCandidateTiming
			// split: the model extracts text, the server owns semantics).
			const recurrenceText = nullableString(candidate.recurrenceText);
			const anchorAt =
				nullableNumber(resolvedTiming.startAt) ??
				nullableNumber(resolvedTiming.dueAt);
			const recurrence =
				recurrenceText !== null && anchorAt !== null
					? parseRecurrenceText(
							recurrenceText,
							getLocalWeekday(
								epochToLocalDate(anchorAt, parseContext.timezone),
							),
						)
					: null;
			// A repetition phrase we couldn't understand (or one without a
			// resolvable first occurrence) needs human review.
			const recurrenceUnresolved =
				recurrenceText !== null && recurrence === null;
			const ambiguousTimingText =
				[
					timingRequiresReview ? getAmbiguousTimingText(candidate) : null,
					recurrenceUnresolved ? recurrenceText : null,
				]
					.filter((part): part is string => Boolean(part))
					.join("; ") || null;
			return {
				actionability: candidate.actionability,
				type: candidate.itemType,
				title: candidate.title,
				summary: nullableString(candidate.summary),
				location: nullableString(candidate.location),
				ownerUserId,
				// Exact/alias match against the household roster; no match → null.
				kidId:
					resolveKidNameToKidId(parseContext.activeKids, candidate.kidName) ??
					null,
				dueAt: nullableNumber(resolvedTiming.dueAt),
				startAt: nullableNumber(resolvedTiming.startAt),
				endAt: nullableNumber(resolvedTiming.endAt),
				allDay: nullableBoolean(resolvedTiming.allDay),
				recurrence,
				confidenceScore: nullableNumber(candidate.confidenceScore),
				requiresReview:
					candidate.requiresReview ||
					timingRequiresReview ||
					recurrenceUnresolved,
				ambiguousTimingText,
				evidenceText: nullableString(candidate.evidenceText),
			};
		});

		const finishedAt = Date.now();
		await ctx.runMutation(internal.quickcreate.completeQuickCreateRun, {
			runId,
			draftCount: drafts.length,
			finishedAt,
		});
		if (args.meter) {
			await ctx.runMutation(internal.ai_usage.complete, {
				opKey,
				nowTs: finishedAt,
			});
		}
		try {
			await ctx.runMutation(internal.billing_metrics.recordProviderCost, {
				householdId: parseContext.householdId,
				feature: "quickcreate_parse",
				provider: provider.provider,
				model: provider.model,
				inputTokens: providerResult.usage?.inputTokens,
				outputTokens: providerResult.usage?.outputTokens,
				totalCostUsd: providerResult.usage?.totalCostUsd,
				idempotencyKey: `quickcreate_parse:${runId}`,
				createdAt: Date.now(),
			});
		} catch (error) {
			// Observation-only; a metrics failure must not fail the quick-create run.
			console.error("[nl-create] cost metric failed", error);
		}
		console.log("[nl-create] run completed", {
			runId,
			draftCount: drafts.length,
		});
		return {
			status: "ok",
			drafts,
			needsClarification: parsed.needsClarification,
		};
	} catch (error) {
		const code: QuickCreateErrorCode = isAbortError(error)
			? "timeout"
			: error instanceof JsonResponseParseError
				? "parse_failed"
				: "provider_failed";
		console.error("[nl-create] run failed", {
			runId,
			code,
			errorMessage: error instanceof Error ? error.message : code,
		});
		await captureAiGeneration({
			traceId: runId,
			spanName: "quickcreate_parse",
			distinctId: parseContext.actorUserId,
			householdId: parseContext.householdId,
			provider: provider.provider,
			model: provider.model,
			latencyMs: Date.now() - startedAt,
			isError: true,
			errorMessage: error instanceof Error ? error.message : code,
		});
		return await fail(code);
	}
}

export const parse = action({
	args: {
		householdId: v.id("households"),
		text: v.string(),
		requestId: v.string(),
	},
	returns: parseReturnsValidator,
	handler: async (ctx, args): Promise<ParseResult> =>
		executeParse(ctx, {
			householdId: args.householdId,
			text: args.text,
			requestId: args.requestId,
			meter: true,
		}),
});

// Unmetered parse for the in-app assistant. The enclosing chat turn is already
// metered as a `chatTurn` unit, so metering here too would double-charge the
// household cap for a single user action. The `quickCreateRuns` audit row is
// still written for traceability.
export const parseInternal = internalAction({
	args: {
		householdId: v.id("households"),
		text: v.string(),
		requestId: v.string(),
	},
	returns: parseReturnsValidator,
	handler: async (ctx, args): Promise<ParseResult> =>
		executeParse(ctx, {
			householdId: args.householdId,
			text: args.text,
			requestId: args.requestId,
			meter: false,
		}),
});
