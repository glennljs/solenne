import {
	createThread as createAgentThread,
	listMessages as listAgentMessages,
	stepCountIs,
	syncStreams,
	vStreamArgs,
} from "@convex-dev/agent";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { ActionCtx, MutationCtx, QueryCtx } from "./_generated/server";
import {
	action,
	internalMutation,
	internalQuery,
	mutation,
	query,
} from "./_generated/server";
import {
	type AiUsageBlockReason,
	aiUsageBlockReasonValidator,
} from "./ai_usage";
import { normalizeActionability } from "./lib/actionability";
import { getAssistantAgent } from "./lib/assistant_agent";
import {
	normalizeAssistantLookupText,
	resolveAssistantMemberName,
} from "./lib/assistant_member_resolution";
import {
	cleanSummaryText,
	confirmProposalForUser,
	describePendingProposalForTool,
	itemPreview,
	itemToEditableFields,
	loadProposalItemsForPreview,
	mergeEditableFields,
	normalizeDraftItem,
	proposalSummary,
	readAssignPayload,
	readCreateItemsPayload,
	rejectProposalForUser,
	requireProposalForCurrentUser,
} from "./lib/assistant_proposals";
import {
	ASSISTANT_DUE_SOON_DAYS,
	ASSISTANT_LIST_SOURCE_LIMIT,
	type AssistantProposal,
	actionabilityValidator,
	type BulkItemPayload,
	bulkItemOperationValidator,
	draftItemValidator,
	type EditableItemPatch,
	editableItemPatchValidator,
	getAssistantMaxOutputTokens,
	getAssistantMaxSteps,
	getAssistantModelName,
	getProposalExpiry,
	itemTypeValidator,
	listItemsDateFieldValidator,
	listItemsSortValidator,
	type Meter,
	meterValidator,
	proposalStatusValidator,
	type RestoreItemsPayload,
	readableStatusValidator,
	type SendMessageResult,
	settableStatusValidator,
} from "./lib/assistant_shared";
import {
	resolveExtractedCandidateTiming,
	resolveQueryTimingRange,
	resolveRescheduledItemTiming,
} from "./lib/email_timing";
import {
	requireAssignableOwner,
	requireHouseholdMember,
	requireUser,
} from "./lib/helpers";
import {
	compareToolItems,
	DAY_MS,
	getDateKey,
	getItemWindowTimestamp,
	getListItemDate,
	getWindowKeys,
	isDueSoonItem,
	isOpenActionItem,
	isOverdueItem,
	isUnassignedActionItem,
	itemMatchesText,
	serializeAssistantToolItem,
	serializeToolItemEvent,
} from "./lib/item_read_model";
import {
	listActiveKidsForHousehold,
	listKidsForHousehold,
	requireKidInHousehold,
	resolveKidNameToKidId,
} from "./lib/kids";
import { captureAiGeneration } from "./lib/llm_analytics";
import {
	getCandidateMessagesById,
	listPendingReviewCandidatesByHousehold,
	serializeReviewCandidateForTool,
} from "./lib/review_queue";

const PENDING_PROPOSAL_LIMIT = 256;
const ASSISTANT_TURN_LOCK_TIMEOUT_MS = 2 * 60 * 1_000;
const ASSISTANT_TURN_WAIT_MS = 10_000;
const ASSISTANT_TURN_POLL_MS = 500;

function serializeProposal(proposal: AssistantProposal) {
	return {
		_id: proposal._id,
		threadId: proposal.threadId,
		componentMessageId: proposal.componentMessageId,
		toolCallId: proposal.toolCallId,
		householdId: proposal.householdId,
		actorUserId: proposal.actorUserId,
		kind: proposal.kind,
		payload: proposal.payload,
		diff: proposal.diff,
		targetItemId: proposal.targetItemId,
		status: proposal.status,
		expiresAt: proposal.expiresAt,
		createdAt: proposal.createdAt,
		appliedAt: proposal.appliedAt,
		rejectedAt: proposal.rejectedAt,
		expiredAt: proposal.expiredAt,
		resultItemIds: proposal.resultItemIds ?? [],
	};
}

const MODEL_TIMING_FIELD_KEYS = [
	"dueAt",
	"startAt",
	"endAt",
	"allDay",
] as const;

function assertNoModelGeneratedTimingFields(fields: EditableItemPatch) {
	for (const key of MODEL_TIMING_FIELD_KEYS) {
		if (Object.hasOwn(fields, key)) {
			throw new ConvexError(
				"Pass natural-language timing through timingText instead of timestamp fields.",
			);
		}
	}
}

function formatResolvedTiming(
	timestamp: number,
	timezone: string,
	allDay = false,
) {
	try {
		return new Intl.DateTimeFormat("en-US", {
			timeZone: timezone,
			weekday: "long",
			month: "long",
			day: "numeric",
			year: "numeric",
			...(allDay ? {} : { hour: "numeric", minute: "2-digit" }),
		}).format(new Date(timestamp));
	} catch {
		return new Intl.DateTimeFormat("en-US", {
			timeZone: "UTC",
			weekday: "long",
			month: "long",
			day: "numeric",
			year: "numeric",
			...(allDay ? {} : { hour: "numeric", minute: "2-digit" }),
		}).format(new Date(timestamp));
	}
}

function describeResolvedTimingPatch(
	fields: EditableItemPatch,
	timezone: string,
) {
	if (typeof fields.startAt === "number") {
		const start = formatResolvedTiming(
			fields.startAt,
			timezone,
			fields.allDay === true,
		);
		return typeof fields.endAt === "number"
			? `Starts ${start}; ends ${formatResolvedTiming(
					fields.endAt,
					timezone,
					fields.allDay === true,
				)}`
			: `Starts ${start}`;
	}
	if (typeof fields.dueAt === "number") {
		return `Due ${formatResolvedTiming(
			fields.dueAt,
			timezone,
			fields.allDay === true,
		)}`;
	}
	return null;
}

function resolvedTimingToPatch(
	resolved:
		| {
				dueAt: number;
				allDay: boolean;
				preservedTime: boolean;
		  }
		| {
				startAt: number;
				endAt: number | null;
				allDay: boolean;
				preservedTime: boolean;
		  },
): EditableItemPatch {
	if ("startAt" in resolved) {
		return {
			dueAt: null,
			startAt: resolved.startAt,
			endAt: resolved.endAt,
			allDay: resolved.allDay,
		};
	}
	return {
		dueAt: resolved.dueAt,
		startAt: null,
		endAt: null,
		allDay: resolved.allDay,
	};
}

function resolveProposalTimingRevision(args: {
	itemType: Doc<"items">["type"];
	timingText: string;
	currentDueAt?: number | null;
	currentStartAt?: number | null;
	currentEndAt?: number | null;
	currentAllDay?: boolean | null;
	ambiguousTimingText?: string | null;
	now: number;
	timezone: string;
	dateFormatPreference: Doc<"households">["dateFormatPreference"] | null;
}) {
	const timingText = args.timingText.trim();
	if (!timingText) return null;
	const candidates = [timingText];
	if (args.ambiguousTimingText?.trim()) {
		candidates.push(`${args.ambiguousTimingText.trim()} ${timingText}`);
	}
	const currentAt = args.currentStartAt ?? args.currentDueAt;
	if (typeof currentAt === "number") {
		candidates.push(`${getDateKey(currentAt, args.timezone)} ${timingText}`);
	}

	for (const candidate of new Set(candidates)) {
		const resolved = resolveRescheduledItemTiming({
			itemType: args.itemType,
			text: candidate,
			currentDueAt: args.currentDueAt ?? undefined,
			currentStartAt: args.currentStartAt ?? undefined,
			currentEndAt: args.currentEndAt ?? undefined,
			currentAllDay: args.currentAllDay ?? undefined,
			anchorMs: args.now,
			timezone: args.timezone,
			dateFormatPreference: args.dateFormatPreference,
		});
		if (!("requiresReviewOverride" in resolved)) {
			const fields = resolvedTimingToPatch(resolved);
			return {
				fields,
				timingText: describeResolvedTimingPatch(fields, args.timezone),
			};
		}
	}
	return null;
}

function getAssistantThreadTitle(household: Doc<"households"> | null) {
	return household ? `Sol - ${household.name}` : "Sol";
}

const PROPOSAL_MUTATION_CLAIM_PHRASES = [
	"created a proposal",
	"created a pending proposal",
	"created one proposal",
	"created two proposals",
	"created 2 proposals",
	"created the proposal",
	"updated that proposal",
	"updated the proposal",
	"updated your proposal",
	"revised that proposal",
	"revised the proposal",
] as const;

const PENDING_CONFIRMATION_PHRASES = [
	"shall i confirm",
	"should i confirm",
	"would you like me to confirm",
	"would you like to confirm",
	"want me to confirm",
] as const;

function normalizeAssistantResponseText(text: string) {
	return text.toLowerCase().replaceAll("\n", " ");
}

function assistantClaimsProposalMutation(text: string) {
	const normalized = normalizeAssistantResponseText(text);
	return PROPOSAL_MUTATION_CLAIM_PHRASES.some((phrase) =>
		normalized.includes(phrase),
	);
}

function assistantOffersPendingConfirmation(text: string) {
	const normalized = normalizeAssistantResponseText(text);
	return PENDING_CONFIRMATION_PHRASES.some((phrase) =>
		normalized.includes(phrase),
	);
}

function pendingProposalId(value: unknown) {
	if (typeof value !== "object" || value === null) return null;
	const id = (value as { _id?: unknown })._id;
	return typeof id === "string" ? id : null;
}

function pendingProposalIdSet(proposals: unknown[]) {
	return new Set(
		proposals.flatMap((proposal) => pendingProposalId(proposal) ?? []),
	);
}

function hasNewPendingProposal(
	proposals: unknown[],
	previousProposalIds: Set<string>,
) {
	return proposals.some((proposal) => {
		const id = pendingProposalId(proposal);
		return id !== null && !previousProposalIds.has(id);
	});
}

function shouldRejectUngroundedProposalResponse(
	text: string,
	pendingProposals: unknown[],
	previousProposalIds: Set<string>,
) {
	if (hasNewPendingProposal(pendingProposals, previousProposalIds)) {
		return false;
	}
	if (assistantClaimsProposalMutation(text)) return true;
	return (
		pendingProposals.length === 0 && assistantOffersPendingConfirmation(text)
	);
}

async function getActiveHouseholdForUser(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	const user = await ctx.db.get(userId);
	if (user?.defaultHouseholdId) {
		const defaultHouseholdId = user.defaultHouseholdId;
		const membership = await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId_and_userId", (q) =>
				q.eq("householdId", defaultHouseholdId).eq("userId", userId),
			)
			.unique();
		if (membership?.status === "active") {
			return membership.householdId;
		}
	}

	const memberships = await ctx.db
		.query("householdMembers")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.take(50);
	const membership = memberships.find(
		(candidate) => candidate.status === "active",
	);
	if (!membership) {
		throw new ConvexError("No active household for assistant thread");
	}
	return membership.householdId;
}

async function requireAssistantThread(
	ctx: QueryCtx | MutationCtx,
	threadId: Id<"assistantThreads">,
) {
	const thread = await ctx.db.get(threadId);
	if (!thread) throw new ConvexError("Assistant thread not found");
	const membership = await requireHouseholdMember(ctx, thread.householdId);
	if (membership.status !== "active") {
		throw new ConvexError("Assistant thread household membership is inactive");
	}
	if (membership.userId !== thread.userId) {
		throw new ConvexError("Assistant thread belongs to another user");
	}
	return thread;
}

async function requireAssistantThreadByComponentThreadId(
	ctx: QueryCtx | MutationCtx,
	componentThreadId: string,
) {
	const thread = await ctx.db
		.query("assistantThreads")
		.withIndex("by_componentThreadId", (q) =>
			q.eq("componentThreadId", componentThreadId),
		)
		.unique();
	if (!thread) throw new ConvexError("Assistant thread not found");
	const membership = await requireHouseholdMember(ctx, thread.householdId);
	if (membership.status !== "active") {
		throw new ConvexError("Assistant thread household membership is inactive");
	}
	if (membership.userId !== thread.userId) {
		throw new ConvexError("Assistant thread belongs to another user");
	}
	return thread;
}

async function listPendingProposalDocs(
	ctx: QueryCtx,
	threadId: Id<"assistantThreads">,
	now: number,
) {
	const proposals = await ctx.db
		.query("assistantProposals")
		.withIndex("by_threadId_and_status_and_expiresAt", (q) =>
			q.eq("threadId", threadId).eq("status", "pending").gt("expiresAt", now),
		)
		.take(PENDING_PROPOSAL_LIMIT);
	return proposals.map(serializeProposal);
}

async function supersedePendingAssignmentProposals(
	ctx: MutationCtx,
	threadId: Id<"assistantThreads">,
	itemId: Id<"items">,
) {
	const proposals = await ctx.db
		.query("assistantProposals")
		.withIndex("by_threadId_and_status_and_expiresAt", (q) =>
			q
				.eq("threadId", threadId)
				.eq("status", "pending")
				.gt("expiresAt", Date.now()),
		)
		.take(PENDING_PROPOSAL_LIMIT);
	const pendingAssignments = proposals.filter(
		(proposal) =>
			proposal.kind === "assign" && proposal.targetItemId === itemId,
	);
	for (const proposal of pendingAssignments) {
		await ctx.db.patch(proposal._id, { status: "superseded" });
	}
	return pendingAssignments.length;
}

async function insertPendingProposal(
	ctx: MutationCtx,
	args: {
		thread: Doc<"assistantThreads">;
		componentMessageId: string;
		toolCallId: string;
		kind: AssistantProposal["kind"];
		payload: unknown;
		diff?: unknown;
		targetItemId?: Id<"items">;
		count?: number;
		now?: number;
	},
) {
	const now = args.now ?? Date.now();
	const proposalId = await ctx.db.insert("assistantProposals", {
		threadId: args.thread._id,
		componentThreadId: args.thread.componentThreadId,
		componentMessageId: args.componentMessageId,
		toolCallId: args.toolCallId,
		householdId: args.thread.householdId,
		actorUserId: args.thread.userId,
		kind: args.kind,
		payload: args.payload,
		diff: args.diff,
		targetItemId: args.targetItemId,
		status: "pending",
		expiresAt: getProposalExpiry(now),
		createdAt: now,
	});
	return {
		status: "proposal" as const,
		proposalId,
		summary: proposalSummary(args.kind, args.count ?? 1),
	};
}

async function deleteThreadScopedRowsBatch(
	ctx: MutationCtx,
	threadId: Id<"assistantThreads">,
) {
	const [proposals, turns] = await Promise.all([
		ctx.db
			.query("assistantProposals")
			.withIndex("by_threadId", (q) => q.eq("threadId", threadId))
			.take(128),
		ctx.db
			.query("assistantTurns")
			.withIndex("by_threadId_and_requestId", (q) => q.eq("threadId", threadId))
			.take(128),
	]);
	for (const proposal of proposals) {
		await ctx.db.delete(proposal._id);
	}
	for (const turn of turns) {
		await ctx.db.delete(turn._id);
	}
	return proposals.length === 128 || turns.length === 128;
}

export const createThread = mutation({
	args: {},
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const householdId = await getActiveHouseholdForUser(ctx, userId);
		await requireHouseholdMember(ctx, householdId);
		const existing = await ctx.db
			.query("assistantThreads")
			.withIndex("by_userId_and_householdId", (q) =>
				q.eq("userId", userId).eq("householdId", householdId),
			)
			.unique();
		if (existing) return existing._id;

		const household = await ctx.db.get(householdId);
		const componentThreadId = await createAgentThread(ctx, components.agent, {
			userId,
			title: getAssistantThreadTitle(household),
		});
		// A fresh thread is intentionally left empty so the Ask surface renders its
		// first-run hero (greeting + composer + data-aware suggestions) rather than a
		// pre-seeded bot bubble. The first real turn writes the first message.
		const now = Date.now();
		return await ctx.db.insert("assistantThreads", {
			componentThreadId,
			userId,
			householdId,
			title: getAssistantThreadTitle(household),
			createdAt: now,
			updatedAt: now,
		});
	},
});

export const listThreads = query({
	args: {},
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const threads = await ctx.db
			.query("assistantThreads")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.take(50);
		const visibleThreads: typeof threads = [];
		for (const thread of threads) {
			const membership = await ctx.db
				.query("householdMembers")
				.withIndex("by_householdId_and_userId", (q) =>
					q.eq("householdId", thread.householdId).eq("userId", userId),
				)
				.unique();
			if (membership?.status === "active") {
				visibleThreads.push(thread);
			}
		}
		return visibleThreads;
	},
});

export const listMessages = query({
	args: {
		threadId: v.id("assistantThreads"),
		paginationOpts: paginationOptsValidator,
		streamArgs: vStreamArgs,
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThread(ctx, args.threadId);
		const page = await listAgentMessages(ctx, components.agent, {
			threadId: thread.componentThreadId,
			paginationOpts: args.paginationOpts,
			excludeToolMessages: true,
			statuses: ["success"],
		});
		const streams = await syncStreams(ctx, components.agent, {
			threadId: thread.componentThreadId,
			streamArgs: args.streamArgs,
		});
		return { ...page, streams };
	},
});

// Mobile reads the transcript without the @convex-dev/agent React streaming hook
// (which would pull the agent SDK + ai/@ai-sdk peers into the Hermes bundle). This
// returns just the message page — newest-first success user/assistant messages
// with text — for the client to reverse and render. Reactive, so confirmProposal's
// "Done…" acknowledgement and settled turns appear without a manual refresh. v1
// shows a working shimmer instead of token-by-token streaming; swap to
// useThreadMessages (and the existing listMessages) when streaming graduates.
export const listMessagesSimple = query({
	args: {
		threadId: v.id("assistantThreads"),
		paginationOpts: paginationOptsValidator,
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThread(ctx, args.threadId);
		return await listAgentMessages(ctx, components.agent, {
			threadId: thread.componentThreadId,
			paginationOpts: args.paginationOpts,
			excludeToolMessages: true,
			statuses: ["success"],
		});
	},
});

export const listPendingProposals = query({
	args: {
		threadId: v.id("assistantThreads"),
	},
	handler: async (ctx, args) => {
		await requireAssistantThread(ctx, args.threadId);
		return await listPendingProposalDocs(ctx, args.threadId, Date.now());
	},
});

const chipToneValidator = v.union(v.literal("read"), v.literal("write"));
const chipIntentValidator = v.union(
	v.literal("overdue"),
	v.literal("dueSoon"),
	v.literal("unassigned"),
	v.literal("assignedToMe"),
	v.literal("thisWeek"),
	v.literal("addItem"),
	v.literal("reschedule"),
	v.literal("ask"),
);

const SUGGEST_CHIP_LIMIT = 5;
const SUGGEST_DAY_MS = DAY_MS;
// Single-item chips inline the item title; long titles read poorly in a pill, so
// fall back to a count-based label past this length.
const SUGGEST_TITLE_MAX = 28;

type SuggestedChip = {
	id: string;
	label: string;
	tone: "read" | "write";
	intent:
		| "overdue"
		| "dueSoon"
		| "unassigned"
		| "assignedToMe"
		| "thisWeek"
		| "addItem"
		| "reschedule"
		| "ask";
};

// Canned chips that teach both modes ("asking" and "doing") and guarantee the
// suggestion row never renders empty (fresh households have no signals yet). The
// client mirrors this list in DEFAULT_ASK_CHIPS for the loading frame.
const SUGGEST_CHIP_FALLBACKS: readonly SuggestedChip[] = [
	{
		id: "fb-week",
		label: "What's due this week?",
		tone: "read",
		intent: "thisWeek",
	},
	{
		id: "fb-mine",
		label: "What's assigned to me?",
		tone: "read",
		intent: "assignedToMe",
	},
	{
		id: "fb-add",
		label: "Add: pay school fees Friday",
		tone: "write",
		intent: "addItem",
	},
	{
		id: "fb-move",
		label: "Move dentist to Friday",
		tone: "write",
		intent: "reschedule",
	},
];

const suggestPrimaryDate = (item: Doc<"items">): number | undefined =>
	item.dueAt ?? item.startAt;

// Data-aware starter/follow-up chips for the Ask surface (PRD §9.4). Reads the
// household's open items and derives the most relevant chips (overdue, due soon,
// unassigned, assigned to me, this week), prioritized and capped, then padded
// with canned fallbacks so both modes are always represented.
export const suggestChips = query({
	args: { householdId: v.id("households") },
	returns: v.object({
		chips: v.array(
			v.object({
				id: v.string(),
				label: v.string(),
				tone: chipToneValidator,
				intent: chipIntentValidator,
			}),
		),
	}),
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		await requireHouseholdMember(ctx, args.householdId);

		const now = Date.now();
		const dueSoonHorizon = now + 2 * SUGGEST_DAY_MS;
		const weekHorizon = now + 7 * SUGGEST_DAY_MS;

		const [newItems, activeItems] = await Promise.all([
			ctx.db
				.query("items")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", args.householdId).eq("status", "new"),
				)
				.take(200),
			ctx.db
				.query("items")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", args.householdId).eq("status", "active"),
				)
				.take(200),
		]);
		const openItems = [...newItems, ...activeItems];
		const actionItems = openItems.filter(
			(item) => normalizeActionability(item.actionability) === "action",
		);

		const overdue = actionItems.filter(
			(item) => typeof item.dueAt === "number" && item.dueAt < now,
		);
		const dueSoon = actionItems
			.filter(
				(item) =>
					typeof item.dueAt === "number" &&
					item.dueAt >= now &&
					item.dueAt <= dueSoonHorizon,
			)
			.sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));
		const unassigned = openItems.filter(isUnassignedActionItem);
		const assignedToMe = openItems.filter(
			(item) => item.ownerUserId === userId,
		);
		const thisWeek = openItems.filter((item) => {
			const at = suggestPrimaryDate(item);
			return typeof at === "number" && at >= now && at <= weekHorizon;
		});

		const chips: SuggestedChip[] = [];
		const seenMessages = new Set<string>();
		const seenIntentTonePairs = new Set<string>();
		const push = (chip: SuggestedChip) => {
			if (chips.length >= SUGGEST_CHIP_LIMIT) return;
			const key = chip.label.trim().toLowerCase();
			const intentToneKey = `${chip.intent}:${chip.tone}`;
			if (seenMessages.has(key) || seenIntentTonePairs.has(intentToneKey))
				return;
			seenMessages.add(key);
			seenIntentTonePairs.add(intentToneKey);
			chips.push(chip);
		};
		const shortTitle = (item: Doc<"items">): string | null => {
			const title = item.title.trim();
			return title.length > 0 && title.length <= SUGGEST_TITLE_MAX
				? title
				: null;
		};

		if (overdue.length > 0) {
			const label =
				overdue.length === 1
					? "1 thing is overdue"
					: `${overdue.length} things are overdue`;
			push({
				id: "overdue",
				label,
				tone: "read",
				intent: "overdue",
			});
		}
		if (dueSoon.length > 0) {
			const title = shortTitle(dueSoon[0]);
			const label = title ? `Is "${title}" coming up?` : "What's due soon?";
			push({
				id: "dueSoon",
				label,
				tone: "read",
				intent: "dueSoon",
			});
		}
		if (unassigned.length === 1) {
			const title = shortTitle(unassigned[0]);
			push(
				title
					? {
							id: "assign-one",
							label: `Assign "${title}" to me`,
							tone: "write",
							intent: "unassigned",
						}
					: {
							id: "unassigned",
							label: "What's unassigned?",
							tone: "read",
							intent: "unassigned",
						},
			);
		} else if (unassigned.length > 1) {
			push({
				id: "unassigned",
				label: "What's unassigned?",
				tone: "read",
				intent: "unassigned",
			});
		}
		if (assignedToMe.length > 0) {
			push({
				id: "mine",
				label: "What's on my plate?",
				tone: "read",
				intent: "assignedToMe",
			});
		}
		if (thisWeek.length > 0) {
			push({
				id: "week",
				label: "This week at a glance",
				tone: "read",
				intent: "thisWeek",
			});
		}

		for (const fallback of SUGGEST_CHIP_FALLBACKS) push(fallback);

		return { chips: chips.slice(0, SUGGEST_CHIP_LIMIT) };
	},
});

function quoteOptions(values: string[]) {
	return values.map((value) => `"${value}"`).join(", ");
}

type AssignmentItemResolution =
	| { kind: "one"; item: Doc<"items"> }
	| { kind: "none" }
	| { kind: "ambiguous"; titles: string[] };

type ProposalCreationResult = {
	status: "proposal";
	proposalId: Id<"assistantProposals">;
	summary: string;
};

type AlreadySatisfiedToolResult = {
	status: "already_satisfied";
	message: string;
	proposalId?: Id<"assistantProposals">;
};

type AssignmentProposalMutationResult =
	| ProposalCreationResult
	| AlreadySatisfiedToolResult;

function resolveAssignmentItemByQuery(
	items: Doc<"items">[],
	itemQuery: string,
): AssignmentItemResolution {
	const normalizedQuery = normalizeAssistantLookupText(itemQuery);
	if (!normalizedQuery) return { kind: "none" };
	const exactTitleMatches = items.filter(
		(item) => normalizeAssistantLookupText(item.title) === normalizedQuery,
	);
	if (exactTitleMatches.length === 1) {
		return { kind: "one", item: exactTitleMatches[0] };
	}
	if (exactTitleMatches.length > 1) {
		return {
			kind: "ambiguous",
			titles: exactTitleMatches.slice(0, 5).map((item) => item.title),
		};
	}

	const titleMatches = items.filter((item) =>
		normalizeAssistantLookupText(item.title).includes(normalizedQuery),
	);
	if (titleMatches.length === 1) return { kind: "one", item: titleMatches[0] };
	if (titleMatches.length > 1) {
		return {
			kind: "ambiguous",
			titles: titleMatches.slice(0, 5).map((item) => item.title),
		};
	}

	const textMatches = items.filter((item) => itemMatchesText(item, itemQuery));
	if (textMatches.length === 1) return { kind: "one", item: textMatches[0] };
	if (textMatches.length > 1) {
		return {
			kind: "ambiguous",
			titles: textMatches.slice(0, 5).map((item) => item.title),
		};
	}
	return { kind: "none" };
}

async function listAssignmentItemCandidates(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
	itemQuery: string,
) {
	const titleSearchItemsPromise =
		itemQuery.length > 0
			? ctx.db
					.query("items")
					.withSearchIndex("search_title", (q) =>
						q.search("title", itemQuery).eq("householdId", householdId),
					)
					.take(ASSISTANT_LIST_SOURCE_LIMIT)
			: Promise.resolve([] as Doc<"items">[]);
	const householdSlicePromise = ctx.db
		.query("items")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(ASSISTANT_LIST_SOURCE_LIMIT);
	const [titleSearchItems, householdSlice] = await Promise.all([
		titleSearchItemsPromise,
		householdSlicePromise,
	]);
	const byId = new Map<Id<"items">, Doc<"items">>();
	for (const item of titleSearchItems) byId.set(item._id, item);
	for (const item of householdSlice) byId.set(item._id, item);
	return [...byId.values()].filter((item) => item.status !== "dismissed");
}

function sleep(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForCompletedAssistantTurn(
	ctx: ActionCtx,
	args: {
		threadId: Id<"assistantThreads">;
		requestId: string;
	},
) {
	const deadline = Date.now() + ASSISTANT_TURN_WAIT_MS;
	while (Date.now() < deadline) {
		await sleep(ASSISTANT_TURN_POLL_MS);
		const completedTurn: { text: string; messageId: string | null } | null =
			await ctx.runQuery(internal.assistant.getCompletedTurn, args);
		if (completedTurn) return completedTurn;
	}
	return null;
}

export const sendMessage = action({
	args: {
		threadId: v.id("assistantThreads"),
		text: v.string(),
		requestId: v.string(),
	},
	returns: v.union(
		v.object({
			status: v.literal("ok"),
			message: v.object({
				text: v.string(),
				messageId: v.union(v.string(), v.null()),
			}),
			pendingProposals: v.array(v.any()),
		}),
		v.object({
			status: v.literal("capped"),
			meter: meterValidator,
			reason: aiUsageBlockReasonValidator,
			pendingProposals: v.array(v.any()),
		}),
		v.object({
			status: v.literal("error"),
			code: v.union(v.literal("provider_failed"), v.literal("empty_input")),
		}),
	),
	handler: async (ctx, args): Promise<SendMessageResult> => {
		const text = args.text.trim();
		if (!text) return { status: "error", code: "empty_input" };

		const thread = await ctx.runQuery(internal.assistant.getThreadForAction, {
			threadId: args.threadId,
		});

		// Turn-level idempotency: if a prior attempt with this requestId already
		// completed, return the stored result instead of re-running the model
		// (which would duplicate messages and proposals). The op-key reservation
		// alone is idempotent for metering, but not for the turn's side effects.
		const completedTurn = await ctx.runQuery(
			internal.assistant.getCompletedTurn,
			{ threadId: args.threadId, requestId: args.requestId },
		);
		if (completedTurn) {
			const pendingProposals: unknown[] = await ctx.runQuery(
				internal.assistant.listPendingProposalsForAction,
				{ threadId: args.threadId },
			);
			return {
				status: "ok",
				message: {
					text: completedTurn.text,
					messageId: completedTurn.messageId,
				},
				pendingProposals,
			};
		}

		const turnStart = await ctx.runMutation(
			internal.assistant.startAssistantTurn,
			{
				threadId: args.threadId,
				userId: thread.userId,
				householdId: thread.householdId,
				requestId: args.requestId,
				nowTs: Date.now(),
			},
		);
		if (turnStart.status === "completed") {
			const pendingProposals: unknown[] = await ctx.runQuery(
				internal.assistant.listPendingProposalsForAction,
				{ threadId: args.threadId },
			);
			return {
				status: "ok",
				message: {
					text: turnStart.text,
					messageId: turnStart.messageId,
				},
				pendingProposals,
			};
		}
		if (turnStart.status === "in_progress") {
			const finishedTurn = await waitForCompletedAssistantTurn(ctx, {
				threadId: args.threadId,
				requestId: args.requestId,
			});
			if (finishedTurn) {
				const pendingProposals: unknown[] = await ctx.runQuery(
					internal.assistant.listPendingProposalsForAction,
					{ threadId: args.threadId },
				);
				return {
					status: "ok",
					message: {
						text: finishedTurn.text,
						messageId: finishedTurn.messageId,
					},
					pendingProposals,
				};
			}
			return { status: "error", code: "provider_failed" };
		}

		const opKey = `chatTurn:${args.threadId}:${args.requestId}`;
		const reservation: {
			reserved: boolean;
			meter: Meter;
			reason?: AiUsageBlockReason;
		} = await ctx.runMutation(internal.ai_usage.reserve, {
			householdId: thread.householdId,
			kind: "chatTurn",
			units: 1,
			opKey,
			nowTs: Date.now(),
		});
		if (!reservation.reserved) {
			const pendingProposals: unknown[] = await ctx.runQuery(
				internal.assistant.listPendingProposalsForAction,
				{ threadId: args.threadId },
			);
			await ctx.runMutation(internal.assistant.recordFailedTurn, {
				threadId: args.threadId,
				requestId: args.requestId,
				code: "capped",
			});
			return {
				status: "capped",
				meter: reservation.meter,
				reason: reservation.reason ?? "usage_limit",
				pendingProposals,
			};
		}

		const generationStartedAt = Date.now();
		try {
			const agent = getAssistantAgent();
			const previousPendingProposalIds = pendingProposalIdSet(
				await ctx.runQuery(internal.assistant.listPendingProposalsForAction, {
					threadId: args.threadId,
				}),
			);
			const result = await agent.streamText(
				ctx,
				{
					threadId: thread.componentThreadId,
					userId: thread.userId,
				},
				{
					prompt: text,
					maxOutputTokens: getAssistantMaxOutputTokens(),
					stopWhen: stepCountIs(getAssistantMaxSteps()),
					// The context handler injects the CURRENT TURN instruction as a
					// mid-conversation system message on purpose; opt in so the AI SDK
					// doesn't warn about system roles in `messages`.
					allowSystemInMessages: true,
				},
				{ saveStreamDeltas: true },
			);
			const [finalText, totalUsage] = await Promise.all([
				result.text,
				result.totalUsage,
			]);
			if (finalText.trim() === "") {
				throw new Error("Assistant provider returned an empty response.");
			}
			const pendingProposals: unknown[] = await ctx.runQuery(
				internal.assistant.listPendingProposalsForAction,
				{ threadId: args.threadId },
			);
			if (
				shouldRejectUngroundedProposalResponse(
					finalText,
					pendingProposals,
					previousPendingProposalIds,
				)
			) {
				const savedMessageIds = [
					result.promptMessageId,
					...(result.savedMessages?.map((message) => message._id) ?? []),
				].filter(
					(messageId): messageId is string => typeof messageId === "string",
				);
				const uniqueMessageIds = [...new Set(savedMessageIds)];
				if (uniqueMessageIds.length > 0) {
					await agent.deleteMessages(ctx, { messageIds: uniqueMessageIds });
				}
				throw new Error(
					"Assistant response claimed a proposal without creating one.",
				);
			}
			await ctx.runMutation(internal.ai_usage.complete, {
				opKey,
				nowTs: Date.now(),
			});
			await captureAiGeneration({
				traceId: args.requestId,
				spanName: "assistant_chat",
				distinctId: thread.userId,
				householdId: thread.householdId,
				provider: "openrouter",
				model: getAssistantModelName(),
				inputTokens: totalUsage.inputTokens,
				outputTokens: totalUsage.outputTokens,
				latencyMs: Date.now() - generationStartedAt,
			});
			const assistantMessages =
				result.savedMessages?.filter(
					(message) => message.message?.role === "assistant",
				) ?? [];
			const assistantMessage = assistantMessages.at(-1);
			const messageId = assistantMessage?._id ?? null;
			await ctx.runMutation(internal.assistant.recordCompletedTurn, {
				threadId: args.threadId,
				userId: thread.userId,
				householdId: thread.householdId,
				requestId: args.requestId,
				text: finalText,
				messageId,
			});
			return {
				status: "ok",
				message: {
					text: finalText,
					messageId,
				},
				pendingProposals,
			};
		} catch (error) {
			console.error("[assistant] turn failed", {
				threadId: args.threadId,
				error,
			});
			await ctx.runMutation(internal.assistant.recordFailedTurn, {
				threadId: args.threadId,
				requestId: args.requestId,
				code: "provider_failed",
			});
			await ctx.runMutation(internal.ai_usage.release, {
				opKey,
				nowTs: Date.now(),
			});
			await captureAiGeneration({
				traceId: args.requestId,
				spanName: "assistant_chat",
				distinctId: thread.userId,
				householdId: thread.householdId,
				provider: "openrouter",
				model: getAssistantModelName(),
				latencyMs: Date.now() - generationStartedAt,
				isError: true,
				errorMessage: error instanceof Error ? error.message : String(error),
			});
			return { status: "error", code: "provider_failed" };
		}
	},
});

export const createAssignProposalByNameFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		itemQuery: v.string(),
		ownerName: v.union(v.string(), v.null()),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const itemQuery = args.itemQuery.trim();
		const ownerName = args.ownerName === null ? null : args.ownerName.trim();
		const candidateItems = await listAssignmentItemCandidates(
			ctx,
			thread.householdId,
			itemQuery,
		);
		const itemResolution = resolveAssignmentItemByQuery(
			candidateItems,
			itemQuery,
		);

		if (itemResolution.kind === "none") {
			return {
				status: "needs_clarification",
				message: `I couldn't find a saved item matching "${itemQuery}". Try the exact item title and I'll prepare the assignment proposal.`,
			};
		}
		if (itemResolution.kind === "ambiguous") {
			return {
				status: "needs_clarification",
				message: `I found multiple saved items matching "${itemQuery}": ${quoteOptions(itemResolution.titles)}. Which one should I change?`,
			};
		}

		const item = itemResolution.item;
		let ownerUserId: Id<"users"> | null = null;
		if (ownerName !== null) {
			const members = await ctx.db
				.query("householdMembers")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", thread.householdId).eq("status", "active"),
				)
				.take(50);
			const ownerResolution = resolveAssistantMemberName(
				members,
				thread.userId,
				ownerName,
			);
			if (ownerResolution.kind === "none") {
				// A kid name here almost always means the user wants the kid tag,
				// not ownership — kids are never assignable owners.
				const kids = await listActiveKidsForHousehold(ctx, thread.householdId);
				const matchedKidId = resolveKidNameToKidId(
					kids.map((kid) => ({
						kidId: kid._id,
						name: kid.name,
						aliases: kid.aliases,
					})),
					ownerName,
				);
				if (matchedKidId) {
					const kidLabel =
						kids.find((kid) => kid._id === matchedKidId)?.name ?? ownerName;
					return {
						status: "needs_clarification",
						message: `"${kidLabel}" is a registered kid, not a household member, so they can't own items. To mark "${item.title}" as being about ${kidLabel}, set the kid tag instead via updateItem with a kid change.`,
					};
				}
				return {
					status: "needs_clarification",
					message: `I couldn't find an active household member named "${ownerName}". Who should I assign "${item.title}" to?`,
				};
			}
			if (ownerResolution.kind === "ambiguous") {
				return {
					status: "needs_clarification",
					message: `I found multiple household members matching "${ownerName}": ${quoteOptions(ownerResolution.names)}. Who should I assign "${item.title}" to?`,
				};
			}
			ownerUserId = ownerResolution.userId;
		}
		if ((item.ownerUserId ?? null) === ownerUserId) {
			const supersededCount = await supersedePendingAssignmentProposals(
				ctx,
				thread._id,
				item._id,
			);
			return {
				status: "already_satisfied",
				message:
					supersededCount > 0
						? `"${item.title}" already has that assignment, so I removed the outdated pending assignment proposal.`
						: ownerName === null
							? `"${item.title}" is already unassigned.`
							: `"${item.title}" is already assigned to ${ownerName}.`,
			};
		}

		const proposal = await insertPendingProposal(ctx, {
			thread,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			kind: "assign",
			targetItemId: item._id,
			payload: { itemId: item._id, ownerUserId },
			diff: {
				before: { title: item.title, ownerUserId: item.ownerUserId ?? null },
				after: { title: item.title, ownerUserId },
			},
		});
		return {
			status: "proposal",
			proposalId: proposal.proposalId,
			summary: proposal.summary,
		};
	},
});

export const confirmProposal = mutation({
	args: {
		proposalId: v.id("assistantProposals"),
		editedPayload: v.optional(v.any()),
	},
	returns: v.object({
		status: proposalStatusValidator,
		resultItemIds: v.array(v.id("items")),
	}),
	handler: async (ctx, args) => {
		const proposal = await requireProposalForCurrentUser(ctx, args.proposalId);
		const result = await confirmProposalForUser(ctx, proposal, {
			editedPayload: args.editedPayload,
			saveAcknowledgement: true,
		});
		return { status: result.status, resultItemIds: result.resultItemIds };
	},
});

export const rejectProposal = mutation({
	args: {
		proposalId: v.id("assistantProposals"),
	},
	returns: v.object({
		status: proposalStatusValidator,
	}),
	handler: async (
		ctx,
		args,
	): Promise<{ status: AssistantProposal["status"] }> => {
		const proposal = await requireProposalForCurrentUser(ctx, args.proposalId);
		return await rejectProposalForUser(ctx, proposal);
	},
});

// Fully clear a thread: the Agent component's messages/streams/thread plus our
// own thread-scoped rows (proposals, turn-idempotency records, the thread row).
// Mirrors the account-deletion cleanup in lib/account_deletion.ts. After this,
// createThread will mint a fresh thread for the household.
export const deleteThread = mutation({
	args: {
		threadId: v.id("assistantThreads"),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const thread = await requireAssistantThread(ctx, args.threadId);
		await ctx.runMutation(components.agent.threads.deleteAllForThreadIdAsync, {
			threadId: thread.componentThreadId,
		});
		const hasMoreRows = await deleteThreadScopedRowsBatch(ctx, args.threadId);
		if (hasMoreRows) {
			await ctx.scheduler.runAfter(
				0,
				internal.assistant.continueDeleteThreadRows,
				{ threadId: args.threadId },
			);
		}
		await ctx.db.delete(thread._id);
		return null;
	},
});

export const continueDeleteThreadRows = internalMutation({
	args: {
		threadId: v.id("assistantThreads"),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const hasMoreRows = await deleteThreadScopedRowsBatch(ctx, args.threadId);
		if (hasMoreRows) {
			await ctx.scheduler.runAfter(
				0,
				internal.assistant.continueDeleteThreadRows,
				{ threadId: args.threadId },
			);
		}
		return null;
	},
});

export const getThreadForAction = internalQuery({
	args: {
		threadId: v.id("assistantThreads"),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThread(ctx, args.threadId);
		return {
			threadId: thread._id,
			componentThreadId: thread.componentThreadId,
			userId: thread.userId,
			householdId: thread.householdId,
		};
	},
});

export const listPendingProposalsForAction = internalQuery({
	args: {
		threadId: v.id("assistantThreads"),
	},
	handler: async (ctx, args) => {
		await requireAssistantThread(ctx, args.threadId);
		return await listPendingProposalDocs(ctx, args.threadId, Date.now());
	},
});

export const listPendingProposalsForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const now = Date.now();
		const pending = await ctx.db
			.query("assistantProposals")
			.withIndex("by_threadId_and_status_and_expiresAt", (q) =>
				q
					.eq("threadId", thread._id)
					.eq("status", "pending")
					.gt("expiresAt", now),
			)
			.take(PENDING_PROPOSAL_LIMIT);
		const [household, members] = await Promise.all([
			ctx.db.get(thread.householdId),
			ctx.db
				.query("householdMembers")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", thread.householdId).eq("status", "active"),
				)
				.take(50),
		]);
		const ownerNames = new Map(
			members.map((member) => [
				member.userId,
				member.userName ?? member.userEmail ?? "Household member",
			]),
		);
		return pending.map((proposal) =>
			describePendingProposalForTool(proposal, {
				timezone: household?.timezone ?? "UTC",
				currentUserId: thread.userId,
				ownerNames,
			}),
		);
	},
});

export const getCompletedTurn = internalQuery({
	args: {
		threadId: v.id("assistantThreads"),
		requestId: v.string(),
	},
	returns: v.union(
		v.object({
			text: v.string(),
			messageId: v.union(v.string(), v.null()),
		}),
		v.null(),
	),
	handler: async (ctx, args) => {
		return await getCompletedTurnDoc(ctx, args);
	},
});

export const startAssistantTurn = internalMutation({
	args: {
		threadId: v.id("assistantThreads"),
		userId: v.id("users"),
		householdId: v.id("households"),
		requestId: v.string(),
		nowTs: v.number(),
	},
	returns: v.union(
		v.object({ status: v.literal("started") }),
		v.object({ status: v.literal("in_progress") }),
		v.object({
			status: v.literal("completed"),
			text: v.string(),
			messageId: v.union(v.string(), v.null()),
		}),
	),
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("assistantTurns")
			.withIndex("by_threadId_and_requestId", (q) =>
				q.eq("threadId", args.threadId).eq("requestId", args.requestId),
			)
			.unique();
		if (existing) {
			const status = existing.status ?? "completed";
			if (status === "completed" && typeof existing.text === "string") {
				return {
					status: "completed" as const,
					text: existing.text,
					messageId: existing.messageId ?? null,
				};
			}
			const lastTouched = existing.updatedAt ?? existing.createdAt;
			if (
				status === "in_progress" &&
				lastTouched > args.nowTs - ASSISTANT_TURN_LOCK_TIMEOUT_MS
			) {
				return { status: "in_progress" as const };
			}
			await ctx.db.patch(existing._id, {
				status: "in_progress",
				userId: args.userId,
				householdId: args.householdId,
				text: undefined,
				messageId: undefined,
				failureCode: undefined,
				failedAt: undefined,
				completedAt: undefined,
				updatedAt: args.nowTs,
			});
			return { status: "started" as const };
		}

		await ctx.db.insert("assistantTurns", {
			threadId: args.threadId,
			userId: args.userId,
			householdId: args.householdId,
			requestId: args.requestId,
			status: "in_progress",
			createdAt: args.nowTs,
			updatedAt: args.nowTs,
		});
		return { status: "started" as const };
	},
});

async function getCompletedTurnDoc(
	ctx: QueryCtx | MutationCtx,
	args: {
		threadId: Id<"assistantThreads">;
		requestId: string;
	},
) {
	const turn = await ctx.db
		.query("assistantTurns")
		.withIndex("by_threadId_and_requestId", (q) =>
			q.eq("threadId", args.threadId).eq("requestId", args.requestId),
		)
		.unique();
	if (!turn) return null;
	const status = turn.status ?? "completed";
	if (status !== "completed" || typeof turn.text !== "string") return null;
	return { text: turn.text, messageId: turn.messageId ?? null };
}

async function recordCompletedTurnDoc(
	ctx: MutationCtx,
	args: {
		threadId: Id<"assistantThreads">;
		userId: Id<"users">;
		householdId: Id<"households">;
		requestId: string;
		text: string;
		messageId: string | null;
	},
) {
	const existing = await ctx.db
		.query("assistantTurns")
		.withIndex("by_threadId_and_requestId", (q) =>
			q.eq("threadId", args.threadId).eq("requestId", args.requestId),
		)
		.unique();
	const now = Date.now();
	if (existing) {
		await ctx.db.patch(existing._id, {
			userId: args.userId,
			householdId: args.householdId,
			status: "completed",
			text: args.text,
			messageId: args.messageId,
			failureCode: undefined,
			completedAt: now,
			updatedAt: now,
		});
		return null;
	}
	await ctx.db.insert("assistantTurns", {
		threadId: args.threadId,
		userId: args.userId,
		householdId: args.householdId,
		requestId: args.requestId,
		status: "completed",
		text: args.text,
		messageId: args.messageId,
		createdAt: now,
		updatedAt: now,
		completedAt: now,
	});
	return null;
}

export const recordCompletedTurn = internalMutation({
	args: {
		threadId: v.id("assistantThreads"),
		userId: v.id("users"),
		householdId: v.id("households"),
		requestId: v.string(),
		text: v.string(),
		messageId: v.union(v.string(), v.null()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		return await recordCompletedTurnDoc(ctx, args);
	},
});

export const recordFailedTurn = internalMutation({
	args: {
		threadId: v.id("assistantThreads"),
		requestId: v.string(),
		code: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const turn = await ctx.db
			.query("assistantTurns")
			.withIndex("by_threadId_and_requestId", (q) =>
				q.eq("threadId", args.threadId).eq("requestId", args.requestId),
			)
			.unique();
		if (!turn || (turn.status ?? "completed") === "completed") return null;
		const now = Date.now();
		await ctx.db.patch(turn._id, {
			status: "failed",
			failureCode: args.code,
			failedAt: now,
			updatedAt: now,
		});
		return null;
	},
});

export const listItemsForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
		status: v.optional(readableStatusValidator),
		due: v.optional(v.union(v.literal("overdue"), v.literal("next_few_days"))),
		window: v.optional(v.union(v.literal("today"), v.literal("this_week"))),
		assignee: v.optional(v.union(v.literal("unassigned"), v.literal("me"))),
		ownerUserId: v.optional(v.id("users")),
		type: v.optional(itemTypeValidator),
		actionability: v.optional(actionabilityValidator),
		query: v.optional(v.string()),
		dateFrom: v.optional(v.number()),
		dateTo: v.optional(v.number()),
		dateField: v.optional(listItemsDateFieldValidator),
		kidId: v.optional(v.id("kids")),
		sort: v.optional(listItemsSortValidator),
		includeDismissed: v.optional(v.boolean()),
		limit: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const household = await ctx.db.get(thread.householdId);
		const limit = Math.min(Math.max(args.limit ?? 50, 1), 100);
		const now = Date.now();
		const sourceLimit = ASSISTANT_LIST_SOURCE_LIMIT;
		const queryText = cleanSummaryText(args.query);
		const dateField = args.dateField ?? "primary";
		const includeDismissed = args.includeDismissed === true;
		let items: Doc<"items">[];
		let sourceMayHaveMore = false;
		if (queryText) {
			const [titleMatches, textFieldSource] = await Promise.all([
				ctx.db
					.query("items")
					.withSearchIndex("search_title", (q) =>
						q.search("title", queryText).eq("householdId", thread.householdId),
					)
					.take(sourceLimit),
				ctx.db
					.query("items")
					.withIndex("by_householdId", (q) =>
						q.eq("householdId", thread.householdId),
					)
					.take(sourceLimit),
			]);
			const byId = new Map<Id<"items">, Doc<"items">>();
			for (const item of titleMatches) byId.set(item._id, item);
			for (const item of textFieldSource) byId.set(item._id, item);
			items = [...byId.values()];
			sourceMayHaveMore =
				titleMatches.length >= sourceLimit ||
				textFieldSource.length >= sourceLimit;
		} else if (args.assignee && !args.due) {
			// Owner-based questions ("What's unassigned?", "What's on my plate?")
			// read the open (new + active) set by status — the SAME dataset the
			// suggestChips chip counts. We deliberately avoid the date-ordered
			// visiblePrimaryDateAt index here: undated items sort last and would be
			// dropped by the slice below, hiding exactly the unassigned items the
			// chip surfaces.
			const [newItems, activeItems] = await Promise.all([
				ctx.db
					.query("items")
					.withIndex("by_householdId_and_status", (q) =>
						q.eq("householdId", thread.householdId).eq("status", "new"),
					)
					.take(sourceLimit),
				ctx.db
					.query("items")
					.withIndex("by_householdId_and_status", (q) =>
						q.eq("householdId", thread.householdId).eq("status", "active"),
					)
					.take(sourceLimit),
			]);
			items = [...newItems, ...activeItems];
			sourceMayHaveMore =
				newItems.length >= sourceLimit || activeItems.length >= sourceLimit;
		} else if (
			args.due &&
			(args.assignee !== undefined || args.ownerUserId !== undefined)
		) {
			const ownerUserId =
				args.assignee === "me"
					? thread.userId
					: args.assignee === "unassigned"
						? undefined
						: args.ownerUserId;
			const statuses =
				args.status && args.status !== "dismissed"
					? [args.status]
					: (["new", "active"] satisfies Array<"new" | "active" | "done">);
			const rowsByStatus = await Promise.all(
				statuses.map((status) => {
					const queryByOwnerAndDue = ctx.db
						.query("items")
						.withIndex(
							"by_householdId_and_ownerUserId_and_status_and_dueAt",
							(q) => {
								const scoped = q
									.eq("householdId", thread.householdId)
									.eq("ownerUserId", ownerUserId)
									.eq("status", status);
								return args.due === "overdue"
									? scoped.lt("dueAt", now)
									: scoped
											.gte("dueAt", now)
											.lte("dueAt", now + ASSISTANT_DUE_SOON_DAYS * DAY_MS);
							},
						);
					return queryByOwnerAndDue
						.order(args.due === "overdue" ? "desc" : "asc")
						.take(Math.min(sourceLimit, limit + 1));
				}),
			);
			items = rowsByStatus.flat();
			sourceMayHaveMore = rowsByStatus.some((rows) => rows.length > limit);
		} else if (args.due) {
			const statuses =
				args.status && args.status !== "dismissed"
					? [args.status]
					: (["new", "active"] satisfies Array<"new" | "active" | "done">);
			const rowsByStatus = await Promise.all(
				statuses.map((status) => {
					const queryByDue = ctx.db
						.query("items")
						.withIndex("by_householdId_and_status_and_dueAt", (q) => {
							const scoped = q
								.eq("householdId", thread.householdId)
								.eq("status", status);
							return args.due === "overdue"
								? scoped.lt("dueAt", now)
								: scoped
										.gte("dueAt", now)
										.lte("dueAt", now + ASSISTANT_DUE_SOON_DAYS * DAY_MS);
						});
					return queryByDue
						.order(args.due === "overdue" ? "desc" : "asc")
						.take(Math.min(sourceLimit, limit + 1));
				}),
			);
			items = rowsByStatus.flat();
			sourceMayHaveMore = rowsByStatus.some((rows) => rows.length > limit);
		} else if (args.ownerUserId) {
			items = await ctx.db
				.query("items")
				.withIndex("by_householdId_and_ownerUserId", (q) =>
					q
						.eq("householdId", thread.householdId)
						.eq("ownerUserId", args.ownerUserId),
				)
				.take(sourceLimit);
			sourceMayHaveMore = items.length >= sourceLimit;
		} else if (args.type) {
			const itemType = args.type;
			items = await ctx.db
				.query("items")
				.withIndex("by_householdId_and_type", (q) =>
					q.eq("householdId", thread.householdId).eq("type", itemType),
				)
				.take(sourceLimit);
			sourceMayHaveMore = items.length >= sourceLimit;
		} else if (args.status) {
			const status = args.status;
			items = await ctx.db
				.query("items")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", thread.householdId).eq("status", status),
				)
				.take(sourceLimit);
			sourceMayHaveMore = items.length >= sourceLimit;
		} else if (args.dateFrom !== undefined || args.dateTo !== undefined) {
			const from = args.dateFrom ?? 0;
			const to = args.dateTo ?? Number.MAX_SAFE_INTEGER;
			if (dateField === "due") {
				items = await ctx.db
					.query("items")
					.withIndex("by_householdId_and_dueAt", (q) =>
						q
							.eq("householdId", thread.householdId)
							.gte("dueAt", from)
							.lte("dueAt", to),
					)
					.take(sourceLimit);
			} else if (dateField === "start") {
				items = await ctx.db
					.query("items")
					.withIndex("by_householdId_and_startAt", (q) =>
						q
							.eq("householdId", thread.householdId)
							.gte("startAt", from)
							.lte("startAt", to),
					)
					.take(sourceLimit);
			} else {
				items = await ctx.db
					.query("items")
					.withIndex("by_householdId_and_visiblePrimaryDateAt", (q) =>
						q
							.eq("householdId", thread.householdId)
							.gte("visiblePrimaryDateAt", from)
							.lte("visiblePrimaryDateAt", to),
					)
					.take(sourceLimit);
			}
			sourceMayHaveMore = items.length >= sourceLimit;
		} else if (includeDismissed) {
			items = await ctx.db
				.query("items")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", thread.householdId),
				)
				.take(sourceLimit);
			sourceMayHaveMore = items.length >= sourceLimit;
		} else {
			items = await ctx.db
				.query("items")
				.withIndex("by_householdId_and_visiblePrimaryDateAt", (q) =>
					q
						.eq("householdId", thread.householdId)
						.gte("visiblePrimaryDateAt", 0),
				)
				.take(sourceLimit);
			sourceMayHaveMore = items.length >= sourceLimit;
		}
		const householdTimezone = household?.timezone ?? "UTC";
		const windowKeys = args.due
			? null
			: getWindowKeys(args.window, now, householdTimezone);
		const filtered = items
			.filter((item) =>
				includeDismissed || args.status === "dismissed"
					? true
					: item.status !== "dismissed",
			)
			.filter((item) => (args.status ? item.status === args.status : true))
			.filter((item) => (args.type ? item.type === args.type : true))
			.filter((item) =>
				args.actionability
					? normalizeActionability(item.actionability) === args.actionability
					: true,
			)
			.filter((item) => (args.due ? isOpenActionItem(item) : true))
			.filter((item) => {
				if (args.due === "overdue") return isOverdueItem(item, now);
				if (args.due === "next_few_days") return isDueSoonItem(item, now);
				return true;
			})
			.filter((item) => {
				if (!windowKeys) return true;
				const timestamp = getItemWindowTimestamp(item);
				return (
					timestamp !== undefined &&
					windowKeys.has(getDateKey(timestamp, householdTimezone))
				);
			})
			.filter((item) => {
				if (args.assignee === "unassigned") return isUnassignedActionItem(item);
				if (args.assignee === "me") return item.ownerUserId === thread.userId;
				return true;
			})
			.filter((item) =>
				args.ownerUserId ? item.ownerUserId === args.ownerUserId : true,
			)
			.filter((item) => (args.kidId ? item.kidId === args.kidId : true))
			.filter((item) => {
				if (args.dateFrom === undefined && args.dateTo === undefined)
					return true;
				const timestamp = getListItemDate(item, dateField);
				if (timestamp === undefined) return false;
				if (args.dateFrom !== undefined && timestamp < args.dateFrom)
					return false;
				if (args.dateTo !== undefined && timestamp > args.dateTo) return false;
				return true;
			})
			.filter((item) => itemMatchesText(item, queryText ?? undefined))
			.sort((left, right) => {
				if (queryText) {
					const normalizedQuery = queryText.toLowerCase();
					const leftExact = left.title.trim().toLowerCase() === normalizedQuery;
					const rightExact =
						right.title.trim().toLowerCase() === normalizedQuery;
					if (leftExact !== rightExact) return leftExact ? -1 : 1;
				}
				return compareToolItems(args.sort ?? "date_asc", dateField)(
					left,
					right,
				);
			});
		const page = filtered.slice(0, limit);
		const hasMore = filtered.length > limit || sourceMayHaveMore;
		const [members, householdKids] = await Promise.all([
			ctx.db
				.query("householdMembers")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", thread.householdId).eq("status", "active"),
				)
				.take(50),
			// Include archived kids so items tagged before an archive keep a label.
			listKidsForHousehold(ctx, thread.householdId),
		]);
		const ownerNames = new Map(
			members.map((member) => [
				member.userId,
				member.userName ?? member.userEmail ?? "Household member",
			]),
		);
		const kidNames = new Map(
			householdKids.map((kid) => [kid._id as string, kid.name]),
		);
		return {
			items: page.map((item) =>
				serializeAssistantToolItem(item, now, householdTimezone, {
					currentUserId: thread.userId,
					ownerNames,
					kidNames,
				}),
			),
			returnedCount: page.length,
			matchedCount: filtered.length,
			limit,
			hasMore,
			exhaustive: !hasMore,
			canBulkAct: !hasMore,
			truncated: hasMore,
			truncationReason: sourceMayHaveMore
				? "The assistant read a bounded slice; narrow the request before applying a bulk action to all matches."
				: filtered.length > limit
					? "More matching items exist than were returned; increase the limit or narrow the request."
					: null,
		};
	},
});

export const listReviewQueueForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
		limit: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const limit = Math.min(Math.max(args.limit ?? 50, 1), 100);
		const candidates = await listPendingReviewCandidatesByHousehold(
			ctx,
			thread.householdId,
			limit,
		);
		const messagesById = await getCandidateMessagesById(ctx, candidates);
		return candidates.map((candidate) =>
			serializeReviewCandidateForTool(
				candidate,
				messagesById.get(candidate.messageId) ?? null,
			),
		);
	},
});

export const getItemForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
		itemId: v.id("items"),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const item = await ctx.db.get(args.itemId);
		if (!item || item.householdId !== thread.householdId) {
			throw new ConvexError("Item not found");
		}
		const [household, members, householdKids] = await Promise.all([
			ctx.db.get(thread.householdId),
			ctx.db
				.query("householdMembers")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", thread.householdId).eq("status", "active"),
				)
				.take(50),
			listKidsForHousehold(ctx, thread.householdId),
		]);
		const ownerNames = new Map(
			members.map((member) => [
				member.userId,
				member.userName ?? member.userEmail ?? "Household member",
			]),
		);
		const kidNames = new Map(
			householdKids.map((kid) => [kid._id as string, kid.name]),
		);
		return {
			...serializeAssistantToolItem(
				item,
				Date.now(),
				household?.timezone ?? "UTC",
				{
					currentUserId: thread.userId,
					ownerNames,
					kidNames,
				},
			),
			evidenceText: item.evidenceText,
		};
	},
});

export const listAssignmentSummaryForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const members = await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId_and_status", (q) =>
				q.eq("householdId", thread.householdId).eq("status", "active"),
			)
			.take(50);
		const [newItems, activeItems] = await Promise.all([
			ctx.db
				.query("items")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", thread.householdId).eq("status", "new"),
				)
				.take(ASSISTANT_LIST_SOURCE_LIMIT),
			ctx.db
				.query("items")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", thread.householdId).eq("status", "active"),
				)
				.take(ASSISTANT_LIST_SOURCE_LIMIT),
		]);
		const openActionItems = [...newItems, ...activeItems].filter(
			isOpenActionItem,
		);
		const countByUser = new Map<Id<"users">, number>();
		for (const item of openActionItems) {
			if (!item.ownerUserId) continue;
			countByUser.set(
				item.ownerUserId,
				(countByUser.get(item.ownerUserId) ?? 0) + 1,
			);
		}
		const summaries = members.map((member) => ({
			userId: member.userId,
			userName: member.userName,
			userEmail: member.userEmail,
			isCurrentUser: member.userId === thread.userId,
			openActionItemCount: countByUser.get(member.userId) ?? 0,
		}));
		return {
			members: summaries,
			membersWithNothingAssigned: summaries.filter(
				(member) => member.openActionItemCount === 0,
			),
			unassignedOpenActionItemCount: openActionItems.filter(
				(item) => !item.ownerUserId,
			).length,
			truncated:
				newItems.length >= ASSISTANT_LIST_SOURCE_LIMIT ||
				activeItems.length >= ASSISTANT_LIST_SOURCE_LIMIT,
		};
	},
});

export const listItemEventsForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
		itemId: v.id("items"),
		limit: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const item = await ctx.db.get(args.itemId);
		if (!item || item.householdId !== thread.householdId) {
			throw new ConvexError("Item not found");
		}
		const limit = Math.min(Math.max(args.limit ?? 20, 1), 50);
		const events = await ctx.db
			.query("itemEvents")
			.withIndex("by_itemId", (q) => q.eq("itemId", args.itemId))
			.order("desc")
			.take(limit);
		return events.map(serializeToolItemEvent);
	},
});

export const resolveItemTimingForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
		text: v.string(),
		itemType: v.optional(itemTypeValidator),
		mode: v.optional(v.union(v.literal("due"), v.literal("start"))),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const household = await ctx.db.get(thread.householdId);
		const itemType =
			args.itemType ?? (args.mode === "start" ? "event" : "task");
		const now = Date.now();
		const timezone = household?.timezone ?? "UTC";
		const timing = resolveExtractedCandidateTiming({
			itemType,
			dueText: args.mode === "start" ? undefined : args.text,
			startText: args.mode === "start" ? args.text : undefined,
			receivedAt: now,
			timezone,
			dateFormatPreference: household?.dateFormatPreference ?? null,
			trustRelativeDates: true,
		});
		// Range phrases ("next week", "next month", "June") don't pin a single
		// timestamp, but they do name a concrete window — resolve it server-side
		// so the model never has to guess epoch values for date filters.
		const range = resolveQueryTimingRange({
			text: args.text,
			anchorMs: now,
			timezone,
			dateFormatPreference: household?.dateFormatPreference ?? null,
		});
		return {
			itemType,
			text: args.text,
			now,
			timezone,
			...timing,
			...(range ?? {}),
		};
	},
});

export const listHouseholdMembersForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const members = await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId_and_status", (q) =>
				q.eq("householdId", thread.householdId).eq("status", "active"),
			)
			.take(50);
		// Flag the caller so the model can resolve "me"/"I"/"my" without guessing.
		return members.map((member) => ({
			...member,
			isCurrentUser: member.userId === thread.userId,
		}));
	},
});

export const listKidsForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const kids = await listActiveKidsForHousehold(ctx, thread.householdId);
		// Names only: kid changes and filters resolve by name server-side, so the
		// model never needs (or sees) kid ids.
		return kids.map((kid) => ({
			name: kid.name,
			aliases: kid.aliases ?? [],
		}));
	},
});

export const resolveKidForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
		kidName: v.string(),
	},
	handler: async (
		ctx,
		args,
	): Promise<
		| { status: "ok"; kidId: Id<"kids">; kidName: string }
		| { status: "needs_clarification"; message: string }
	> => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const kids = await listActiveKidsForHousehold(ctx, thread.householdId);
		if (kids.length === 0) {
			return {
				status: "needs_clarification",
				message:
					"This household has no registered kids yet. Kids can be added in household settings.",
			};
		}
		const kidId = resolveKidNameToKidId(
			kids.map((kid) => ({
				kidId: kid._id,
				name: kid.name,
				aliases: kid.aliases,
			})),
			args.kidName,
		);
		if (!kidId) {
			return {
				status: "needs_clarification",
				message: `I couldn't match "${args.kidName.trim()}" to one registered kid. Registered kids: ${kids
					.map((kid) => `"${kid.name}"`)
					.join(", ")}.`,
			};
		}
		const kid = kids.find((entry) => entry._id === kidId);
		return { status: "ok", kidId, kidName: kid?.name ?? args.kidName.trim() };
	},
});

export const createCreateItemsProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		text: v.string(),
		drafts: v.array(draftItemValidator),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const defaultOwnerUserId = thread.userId;
		const drafts = args.drafts.map((draft) =>
			draft.ownerUserId === undefined && defaultOwnerUserId
				? { ...draft, ownerUserId: defaultOwnerUserId }
				: draft,
		);
		// Reject owners that aren't active members now, rather than letting the
		// proposal preview promise an assignment that fails at confirm time.
		for (const draft of drafts) {
			await requireAssignableOwner(
				ctx,
				thread.householdId,
				draft.ownerUserId ?? undefined,
			);
		}
		return await insertPendingProposal(ctx, {
			thread,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			kind: "createItems",
			payload: {
				text: args.text,
				drafts: drafts.map(normalizeDraftItem),
			},
			diff: {
				after: drafts.map((draft) => ({
					title: draft.title,
					type: draft.type,
					dueAt: draft.dueAt,
					startAt: draft.startAt,
				})),
			},
			count: drafts.length,
		});
	},
});

async function insertUpdateItemProposal(
	ctx: MutationCtx,
	args: {
		thread: Doc<"assistantThreads">;
		item: Doc<"items">;
		componentMessageId: string;
		toolCallId: string;
		fields: EditableItemPatch;
	},
) {
	const before = itemToEditableFields(args.item);
	const after = mergeEditableFields(before, args.fields);
	return await insertPendingProposal(ctx, {
		thread: args.thread,
		componentMessageId: args.componentMessageId,
		toolCallId: args.toolCallId,
		kind: "updateItem",
		targetItemId: args.item._id,
		payload: { itemId: args.item._id, fields: args.fields },
		diff: { before, after },
	});
}

export const createUpdateItemProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		itemId: v.id("items"),
		fields: editableItemPatchValidator,
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const item = await ctx.db.get(args.itemId);
		if (!item || item.householdId !== thread.householdId) {
			throw new ConvexError("Item not found");
		}
		const fields = args.fields;
		assertNoModelGeneratedTimingFields(fields);
		await requireKidInHousehold(ctx, thread.householdId, fields.kidId);
		return await insertUpdateItemProposal(ctx, {
			thread,
			item,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			fields,
		});
	},
});

export const createRescheduleItemProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		itemId: v.id("items"),
		timingText: v.string(),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const item = await ctx.db.get(args.itemId);
		if (!item || item.householdId !== thread.householdId) {
			throw new ConvexError("Item not found");
		}
		const timingText = args.timingText.trim();
		if (!timingText) {
			return {
				status: "clarification" as const,
				message: "Ask the user for a specific day or time.",
			};
		}
		const household = await ctx.db.get(thread.householdId);
		const resolved = resolveRescheduledItemTiming({
			itemType: item.type,
			text: timingText,
			currentDueAt: item.dueAt,
			currentStartAt: item.startAt,
			currentEndAt: item.endAt,
			currentAllDay: item.allDay,
			anchorMs: Date.now(),
			timezone: household?.timezone ?? "UTC",
			dateFormatPreference: household?.dateFormatPreference ?? null,
		});
		if ("requiresReviewOverride" in resolved) {
			return {
				status: "clarification" as const,
				message: `I couldn't resolve "${timingText}" to one specific date and time. Ask the user to clarify.`,
			};
		}
		const fields: EditableItemPatch =
			"startAt" in resolved
				? {
						startAt: resolved.startAt,
						endAt: resolved.endAt,
						allDay: resolved.allDay,
					}
				: {
						dueAt: resolved.dueAt,
						allDay: resolved.allDay,
					};
		const proposal = await insertUpdateItemProposal(ctx, {
			thread,
			item,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			fields,
		});
		return {
			...proposal,
			preservedTime: resolved.preservedTime,
		};
	},
});

export const createSetStatusProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		itemId: v.id("items"),
		status: settableStatusValidator,
	},
	handler: async (ctx, args): Promise<AssignmentProposalMutationResult> => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const item = await ctx.db.get(args.itemId);
		if (!item || item.householdId !== thread.householdId) {
			throw new ConvexError("Item not found");
		}
		return await insertPendingProposal(ctx, {
			thread,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			kind: "setStatus",
			targetItemId: args.itemId,
			payload: { itemId: args.itemId, status: args.status },
			diff: {
				before: { title: item.title, status: item.status },
				after: { title: item.title, status: args.status },
			},
		});
	},
});

export const createAssignProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		itemId: v.id("items"),
		ownerUserId: v.union(v.id("users"), v.null()),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const item = await ctx.db.get(args.itemId);
		if (!item || item.householdId !== thread.householdId) {
			throw new ConvexError("Item not found");
		}
		await requireAssignableOwner(
			ctx,
			thread.householdId,
			args.ownerUserId ?? undefined,
		);
		if ((item.ownerUserId ?? null) === args.ownerUserId) {
			const supersededCount = await supersedePendingAssignmentProposals(
				ctx,
				thread._id,
				item._id,
			);
			return {
				status: "already_satisfied" as const,
				message:
					supersededCount > 0
						? `"${item.title}" already has that assignment, so I removed the outdated pending assignment proposal.`
						: args.ownerUserId
							? `"${item.title}" is already assigned to that person.`
							: `"${item.title}" is already unassigned.`,
			};
		}
		return await insertPendingProposal(ctx, {
			thread,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			kind: "assign",
			targetItemId: args.itemId,
			payload: { itemId: args.itemId, ownerUserId: args.ownerUserId },
			diff: {
				before: { title: item.title, ownerUserId: item.ownerUserId ?? null },
				after: { title: item.title, ownerUserId: args.ownerUserId },
			},
		});
	},
});

export const createDismissProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		itemId: v.id("items"),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const item = await ctx.db.get(args.itemId);
		if (!item || item.householdId !== thread.householdId) {
			throw new ConvexError("Item not found");
		}
		return await insertPendingProposal(ctx, {
			thread,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			kind: "dismiss",
			targetItemId: args.itemId,
			payload: { itemId: args.itemId },
			diff: {
				before: { title: item.title, status: item.status },
				after: { title: item.title, status: "dismissed" },
			},
		});
	},
});

export const createBulkItemActionProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		itemIds: v.array(v.id("items")),
		operation: bulkItemOperationValidator,
		ownerUserId: v.optional(v.union(v.id("users"), v.null())),
		status: v.optional(settableStatusValidator),
		fields: v.optional(editableItemPatchValidator),
		timingText: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		let items = await loadProposalItemsForPreview(
			ctx,
			thread.householdId,
			args.itemIds,
		);
		if (args.operation === "assign") {
			await requireAssignableOwner(
				ctx,
				thread.householdId,
				args.ownerUserId ?? undefined,
			);
		}
		if (args.operation === "setStatus" && !args.status) {
			throw new ConvexError("Bulk status proposals require a status");
		}
		let fields: EditableItemPatch = args.fields ?? {};
		assertNoModelGeneratedTimingFields(fields);
		await requireKidInHousehold(ctx, thread.householdId, fields.kidId);
		let resolvedTimingText: string | null = null;
		if (args.operation === "updateFields" && args.timingText?.trim()) {
			const household = await ctx.db.get(thread.householdId);
			const usesStart = items.map(
				(item) =>
					item.startAt !== undefined ||
					(item.dueAt === undefined &&
						(item.type === "event" || item.type === "pickup")),
			);
			if (!usesStart.every((value) => value === usesStart[0])) {
				return {
					status: "needs_clarification" as const,
					message:
						"Those items mix event start times and task due dates. Ask the user to update them separately.",
				};
			}
			const timing = resolveExtractedCandidateTiming({
				itemType: usesStart[0] ? "event" : "task",
				dueText: usesStart[0] ? undefined : args.timingText,
				startText: usesStart[0] ? args.timingText : undefined,
				receivedAt: Date.now(),
				timezone: household?.timezone ?? "UTC",
				dateFormatPreference: household?.dateFormatPreference ?? null,
				trustRelativeDates: true,
			});
			if (
				timing.requiresReviewOverride === true ||
				(usesStart[0]
					? typeof timing.startAt !== "number"
					: typeof timing.dueAt !== "number")
			) {
				return {
					status: "needs_clarification" as const,
					message: `I couldn't resolve "${args.timingText}" to one specific date and time. Ask the user to clarify.`,
				};
			}
			const timingFields: EditableItemPatch = usesStart[0]
				? {
						dueAt: null,
						startAt: timing.startAt,
						endAt: timing.endAt ?? null,
						allDay: timing.allDay ?? false,
					}
				: {
						dueAt: timing.dueAt,
						startAt: null,
						endAt: null,
						allDay: timing.allDay ?? false,
					};
			fields = { ...fields, ...timingFields };
			resolvedTimingText = describeResolvedTimingPatch(
				timingFields,
				household?.timezone ?? "UTC",
			);
		}
		if (args.operation === "updateFields" && Object.keys(fields).length === 0) {
			throw new ConvexError(
				"Bulk update proposals require fields or timingText",
			);
		}
		if (args.operation === "updateFields" && fields.ownerUserId) {
			await requireAssignableOwner(ctx, thread.householdId, fields.ownerUserId);
		}
		if (args.operation === "assign") {
			items = items.filter(
				(item) => (item.ownerUserId ?? null) !== (args.ownerUserId ?? null),
			);
			if (items.length === 0) {
				return {
					status: "already_satisfied" as const,
					message: "All selected items already have that assignment.",
				};
			}
		}
		const preview = itemPreview(items);
		const payload: BulkItemPayload = {
			operation: args.operation,
			itemIds: items.map((item) => item._id),
			ownerUserId: args.ownerUserId ?? null,
			status: args.status,
			fields,
			preview,
		};
		const proposal = await insertPendingProposal(ctx, {
			thread,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			kind: "bulkItemAction",
			payload,
			diff: {
				before: {
					items: preview,
				},
				after: {
					operation: args.operation,
					ownerUserId: args.ownerUserId ?? null,
					status: args.status ?? null,
					fields,
				},
			},
			count: items.length,
		});
		return {
			status: "proposal" as const,
			proposalId: proposal.proposalId,
			summary: proposal.summary,
			resolvedTimingText,
		};
	},
});

export const createRestoreItemsProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		itemIds: v.array(v.id("items")),
		status: v.optional(v.union(v.literal("new"), v.literal("active"))),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const items = await loadProposalItemsForPreview(
			ctx,
			thread.householdId,
			args.itemIds,
		);
		const notDismissed = items.find((item) => item.status !== "dismissed");
		if (notDismissed) {
			throw new ConvexError("Only dismissed items can be restored");
		}
		const restoreStatus = args.status ?? "new";
		const preview = itemPreview(items);
		const payload: RestoreItemsPayload = {
			itemIds: args.itemIds,
			status: restoreStatus,
			preview,
		};
		return await insertPendingProposal(ctx, {
			thread,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			kind: "restoreItems",
			payload,
			diff: {
				before: { items: preview, status: "dismissed" },
				after: { status: restoreStatus },
			},
			count: args.itemIds.length,
		});
	},
});

// Revise a still-pending proposal in place: supersede the old one and emit a
// fresh pending proposal with the change applied. This is how the assistant
// edits a proposal the user hasn't confirmed yet — its item doesn't exist, so
// assignItem/updateItem can't reach it.
export const revisePendingProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		proposalId: v.id("assistantProposals"),
		ownerUserId: v.optional(v.union(v.id("users"), v.null())),
		fields: v.optional(editableItemPatchValidator),
		timingText: v.optional(v.string()),
		draftIndexes: v.optional(v.array(v.number())),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const proposal = await ctx.db.get(args.proposalId);
		if (!proposal || proposal.threadId !== thread._id) {
			throw new ConvexError("Proposal not found");
		}
		const now = Date.now();
		if (proposal.status !== "pending" || proposal.expiresAt <= now) {
			throw new ConvexError(
				"Proposal is no longer pending; nothing to revise.",
			);
		}
		const ownerProvided = args.ownerUserId !== undefined;
		const fieldsProvided = args.fields !== undefined;
		const timingProvided =
			typeof args.timingText === "string" && args.timingText.trim().length > 0;
		if (!ownerProvided && !fieldsProvided && !timingProvided) {
			throw new ConvexError(
				"Specify ownerUserId, fields, and/or timingText to revise.",
			);
		}
		const patch: EditableItemPatch = args.fields ?? {};
		assertNoModelGeneratedTimingFields(patch);
		await requireKidInHousehold(ctx, thread.householdId, patch.kidId);
		// Explicit ownerUserId wins; otherwise honor an ownerUserId inside fields.
		const ownerInPatch = Object.hasOwn(patch, "ownerUserId");
		const applyOwner = ownerProvided || ownerInPatch;
		const nextOwner: Id<"users"> | null = ownerProvided
			? (args.ownerUserId ?? null)
			: ((patch.ownerUserId ?? null) as Id<"users"> | null);
		if (applyOwner) {
			await requireAssignableOwner(
				ctx,
				thread.householdId,
				nextOwner ?? undefined,
			);
		}

		let newPayload: unknown;
		let newDiff: unknown;
		let targetItemId: Id<"items"> | undefined;
		let summaryCount = 1;
		let resolvedTimingText: string | null = null;
		const household = timingProvided
			? await ctx.db.get(thread.householdId)
			: null;
		const timezone = household?.timezone ?? "UTC";
		const dateFormatPreference = household?.dateFormatPreference ?? null;

		if (proposal.kind === "createItems") {
			const { drafts } = readCreateItemsPayload(proposal.payload);
			const text = (proposal.payload as { text?: string }).text ?? "";
			const targetIndexes =
				args.draftIndexes && args.draftIndexes.length > 0
					? new Set(args.draftIndexes)
					: null;
			if (targetIndexes) {
				for (const index of targetIndexes) {
					if (!Number.isInteger(index) || index < 0 || index >= drafts.length) {
						throw new ConvexError("Draft index is out of range.");
					}
				}
			}
			let failedTiming = false;
			const nextDrafts = drafts.map((draft, index) => {
				if (targetIndexes !== null && !targetIndexes.has(index)) return draft;
				const timingRevision = timingProvided
					? resolveProposalTimingRevision({
							itemType: draft.type,
							timingText: args.timingText ?? "",
							currentDueAt: draft.dueAt,
							currentStartAt: draft.startAt,
							currentEndAt: draft.endAt,
							currentAllDay: draft.allDay,
							ambiguousTimingText: draft.ambiguousTimingText,
							now,
							timezone,
							dateFormatPreference,
						})
					: null;
				if (timingProvided && !timingRevision) {
					failedTiming = true;
					return draft;
				}
				if (timingRevision?.timingText) {
					resolvedTimingText = timingRevision.timingText;
				}
				return normalizeDraftItem({
					...draft,
					...patch,
					...(timingRevision?.fields ?? {}),
					ownerUserId: applyOwner ? nextOwner : (draft.ownerUserId ?? null),
					...(timingRevision
						? { requiresReview: false, ambiguousTimingText: null }
						: {}),
				});
			});
			if (failedTiming) {
				return {
					status: "needs_clarification" as const,
					message: `I couldn't resolve "${args.timingText}" to one specific date and time. Ask the user to clarify.`,
				};
			}
			const changed = nextDrafts.some(
				(draft, index) =>
					JSON.stringify(draft) !== JSON.stringify(drafts[index]),
			);
			if (!changed) {
				return {
					status: "already_satisfied" as const,
					message:
						"That pending proposal already matches the requested changes.",
				};
			}
			newPayload = { text, drafts: nextDrafts };
			newDiff = {
				after: nextDrafts.map((draft) => ({
					title: draft.title,
					type: draft.type,
					dueAt: draft.dueAt,
					startAt: draft.startAt,
				})),
			};
			summaryCount = nextDrafts.length;
		} else if (proposal.kind === "updateItem") {
			const payload = proposal.payload as {
				itemId: Id<"items">;
				fields?: EditableItemPatch;
			};
			const item = await ctx.db.get(payload.itemId);
			if (!item || item.householdId !== thread.householdId) {
				throw new ConvexError("Item not found");
			}
			const proposedFields = mergeEditableFields(
				itemToEditableFields(item),
				payload.fields ?? {},
			);
			const timingRevision = timingProvided
				? resolveProposalTimingRevision({
						itemType: item.type,
						timingText: args.timingText ?? "",
						currentDueAt: proposedFields.dueAt,
						currentStartAt: proposedFields.startAt,
						currentEndAt: proposedFields.endAt,
						currentAllDay: proposedFields.allDay,
						now,
						timezone,
						dateFormatPreference,
					})
				: null;
			if (timingProvided && !timingRevision) {
				return {
					status: "needs_clarification" as const,
					message: `I couldn't resolve "${args.timingText}" to one specific date and time. Ask the user to clarify.`,
				};
			}
			resolvedTimingText = timingRevision?.timingText ?? null;
			const mergedFields: EditableItemPatch = {
				...(payload.fields ?? {}),
				...patch,
				...(timingRevision?.fields ?? {}),
			};
			if (ownerProvided) mergedFields.ownerUserId = nextOwner;
			const before = itemToEditableFields(item);
			const after = mergeEditableFields(before, mergedFields);
			newPayload = { itemId: payload.itemId, fields: mergedFields };
			newDiff = { before, after };
			targetItemId = payload.itemId;
		} else if (proposal.kind === "assign") {
			const payload = readAssignPayload(proposal.payload);
			const item = await ctx.db.get(payload.itemId);
			if (!item || item.householdId !== thread.householdId) {
				throw new ConvexError("Item not found");
			}
			const owner = applyOwner ? nextOwner : payload.ownerUserId;
			if (timingProvided) {
				throw new ConvexError(
					"Timing changes cannot be applied to an assignment proposal.",
				);
			}
			if (owner === payload.ownerUserId) {
				return {
					status: "already_satisfied" as const,
					message: "That pending assignment already matches the request.",
				};
			}
			if ((item.ownerUserId ?? null) === owner) {
				await ctx.db.patch(proposal._id, { status: "superseded" });
				return {
					status: "already_satisfied" as const,
					message: `"${item.title}" already has that assignment, so I removed the outdated pending proposal.`,
				};
			}
			newPayload = { itemId: payload.itemId, ownerUserId: owner };
			newDiff = {
				before: { title: item.title, ownerUserId: item.ownerUserId ?? null },
				after: { title: item.title, ownerUserId: owner },
			};
			targetItemId = payload.itemId;
		} else {
			throw new ConvexError(
				`Cannot revise a ${proposal.kind} proposal. Reject it and create a new one instead.`,
			);
		}

		await ctx.db.patch(proposal._id, { status: "superseded" });
		const newProposal = await insertPendingProposal(ctx, {
			thread,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			kind: proposal.kind,
			payload: newPayload,
			diff: newDiff,
			targetItemId,
			count: summaryCount,
			now,
		});
		return {
			status: "proposal" as const,
			proposalId: newProposal.proposalId,
			summary: newProposal.summary,
			resolvedTimingText,
			responseInstruction: resolvedTimingText
				? `Tell the user the revised proposal timing is exactly: ${resolvedTimingText}. Do not use a date or time from the tool arguments, an earlier proposal, or the stored item.`
				: null,
		};
	},
});

export const confirmPendingProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		proposalId: v.id("assistantProposals"),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const proposal = await ctx.db.get(args.proposalId);
		if (!proposal || proposal.threadId !== thread._id) {
			throw new ConvexError("Proposal not found");
		}
		const result = await confirmProposalForUser(ctx, proposal, {
			saveAcknowledgement: false,
		});
		return {
			status: result.status,
			resultItemIds: result.resultItemIds,
			acknowledgement: result.acknowledgement,
		};
	},
});

export const rejectPendingProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		proposalId: v.id("assistantProposals"),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const proposal = await ctx.db.get(args.proposalId);
		if (!proposal || proposal.threadId !== thread._id) {
			throw new ConvexError("Proposal not found");
		}
		return await rejectProposalForUser(ctx, proposal);
	},
});

export const recordAssistantUsageEvent = internalMutation({
	args: {
		componentThreadId: v.string(),
		provider: v.string(),
		model: v.string(),
		inputTokens: v.optional(v.number()),
		outputTokens: v.optional(v.number()),
		totalTokens: v.optional(v.number()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const thread = await ctx.db
			.query("assistantThreads")
			.withIndex("by_componentThreadId", (q) =>
				q.eq("componentThreadId", args.componentThreadId),
			)
			.unique();
		if (!thread) return null;
		await ctx.db.insert("aiUsageEvents", {
			householdId: thread.householdId,
			kind: "chatTurn",
			provider: args.provider,
			model: args.model,
			inputTokens: args.inputTokens,
			outputTokens: args.outputTokens,
			totalTokens: args.totalTokens,
			units: 1,
			createdAt: Date.now(),
		});
		return null;
	},
});

export const expirePendingProposals = internalMutation({
	args: {},
	returns: v.number(),
	handler: async (ctx) => {
		const now = Date.now();
		const proposals = await ctx.db
			.query("assistantProposals")
			.withIndex("by_status_and_expiresAt", (q) =>
				q.eq("status", "pending").lte("expiresAt", now),
			)
			.take(128);
		for (const proposal of proposals) {
			await ctx.db.patch(proposal._id, {
				status: "expired",
				expiredAt: now,
			});
		}
		return proposals.length;
	},
});

export const getThreadByComponentThreadIdForTool = internalQuery({
	args: {
		componentThreadId: v.string(),
	},
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		return {
			threadId: thread._id,
			componentThreadId: thread.componentThreadId,
			userId: thread.userId,
			householdId: thread.householdId,
		};
	},
});
