import {
	Agent,
	type ContextOptions,
	createThread as createAgentThread,
	createTool,
	listMessages as listAgentMessages,
	saveMessage as saveAgentMessage,
	stepCountIs,
	syncStreams,
	vStreamArgs,
} from "@convex-dev/agent";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { ToolSet } from "ai";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { z } from "zod/v4";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
	action,
	internalMutation,
	internalQuery,
	mutation,
	query,
} from "./_generated/server";
import {
	applyAssign,
	applyCreateItem,
	applyDismiss,
	applyRestore,
	applySetStatus,
	applyUpdateItem,
} from "./items";
import { normalizeActionability } from "./lib/actionability";
import { resolveExtractedCandidateTiming } from "./lib/email_timing";
import { requireHouseholdMember, requireUser } from "./lib/helpers";
import { captureAiGeneration } from "./lib/llm_analytics";

const DEFAULT_ASSISTANT_MODEL = "openai/gpt-4.1-mini";
const DEFAULT_ASSISTANT_MAX_STEPS = 8;
const DEFAULT_ASSISTANT_MAX_OUTPUT_TOKENS = 1_200;
// How many prior thread messages to replay into the model each turn. The agent
// SDK default is 100, which (a) replays stale tool dumps and assertions back into
// context — risking "context poisoning" where the model anchors on an old count
// like "10 unassigned" instead of re-reading via tools — and (b) bloats every
// turn. We keep a small window for pronoun/reference resolution ("assign that to
// me") and rely on tools for current state. Tunable via ASSISTANT_RECENT_MESSAGES.
const DEFAULT_ASSISTANT_RECENT_MESSAGES = 12;
const DEFAULT_ASSISTANT_PROPOSAL_TTL_MS = 24 * 60 * 60 * 1_000;
const DEFAULT_ASSISTANT_BASE_URL = "https://openrouter.ai/api/v1";
const ASSISTANT_NAME = "SolenneAssistant";
const DAY_MS = 24 * 60 * 60 * 1_000;
const ASSISTANT_DUE_SOON_DAYS = 2;
const ASSISTANT_LIST_SOURCE_LIMIT = 200;
const ASSISTANT_BULK_ITEM_LIMIT = 25;

const editableOptionalString = v.union(v.string(), v.null());
const editableOptionalNumber = v.union(v.number(), v.null());
const editableOptionalBoolean = v.union(v.boolean(), v.null());
const editableOptionalUserId = v.union(v.id("users"), v.null());
const itemTypeValidator = v.union(
	v.literal("task"),
	v.literal("event"),
	v.literal("deadline"),
	v.literal("payment"),
	v.literal("form"),
	v.literal("pickup"),
	v.literal("bring"),
	v.literal("other"),
);
const actionabilityValidator = v.union(v.literal("action"), v.literal("fyi"));
const editableItemFields = {
	actionability: actionabilityValidator,
	type: itemTypeValidator,
	title: v.string(),
	summary: editableOptionalString,
	location: editableOptionalString,
	ownerUserId: v.optional(editableOptionalUserId),
	dueAt: editableOptionalNumber,
	startAt: editableOptionalNumber,
	endAt: editableOptionalNumber,
	allDay: editableOptionalBoolean,
} as const;
const draftItemValidator = v.object({
	...editableItemFields,
	confidenceScore: v.union(v.number(), v.null()),
	requiresReview: v.boolean(),
	ambiguousTimingText: editableOptionalString,
	evidenceText: editableOptionalString,
});
const proposalStatusValidator = v.union(
	v.literal("pending"),
	v.literal("applied"),
	v.literal("rejected"),
	v.literal("expired"),
	v.literal("superseded"),
);
const settableStatusValidator = v.union(
	v.literal("new"),
	v.literal("active"),
	v.literal("done"),
);
const readableStatusValidator = v.union(
	v.literal("new"),
	v.literal("active"),
	v.literal("done"),
	v.literal("dismissed"),
);
const bulkItemOperationValidator = v.union(
	v.literal("assign"),
	v.literal("setStatus"),
	v.literal("dismiss"),
	v.literal("updateFields"),
);
const listItemsSortValidator = v.union(
	v.literal("date_asc"),
	v.literal("date_desc"),
	v.literal("created_desc"),
	v.literal("created_asc"),
	v.literal("title_asc"),
);
const listItemsDateFieldValidator = v.union(
	v.literal("primary"),
	v.literal("due"),
	v.literal("start"),
);
const meterValidator = v.object({
	period: v.string(),
	cap: v.union(v.literal("unlimited"), v.number()),
	completedUnits: v.number(),
	reservedUnits: v.number(),
	remainingUnits: v.union(v.literal("unlimited"), v.number()),
});

type EditableItemFields = {
	actionability: "action" | "fyi";
	type: Doc<"items">["type"];
	title: string;
	summary: string | null;
	location: string | null;
	ownerUserId?: Id<"users"> | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
};
type DraftItem = EditableItemFields & {
	confidenceScore: number | null;
	requiresReview: boolean;
	ambiguousTimingText: string | null;
	evidenceText: string | null;
};
type EditableItemPatch = Partial<EditableItemFields>;
type AssistantProposal = Doc<"assistantProposals">;
type BulkItemOperation = "assign" | "setStatus" | "dismiss" | "updateFields";
type BulkItemPayload = {
	operation: BulkItemOperation;
	itemIds: Id<"items">[];
	ownerUserId?: Id<"users"> | null;
	status?: "new" | "active" | "done";
	fields?: EditableItemPatch;
	preview: Array<{ itemId: Id<"items">; title: string }>;
};
type RestoreItemsPayload = {
	itemIds: Id<"items">[];
	status: "new" | "active";
	preview: Array<{ itemId: Id<"items">; title: string }>;
};
type Meter = {
	period: string;
	cap: "unlimited" | number;
	completedUnits: number;
	reservedUnits: number;
	remainingUnits: "unlimited" | number;
};
type SendMessageResult =
	| {
			status: "ok";
			message: {
				text: string;
				messageId: string | null;
			};
			pendingProposals: unknown[];
	  }
	| {
			status: "capped";
			meter: Meter;
			pendingProposals: unknown[];
	  }
	| {
			status: "error";
			code: "provider_failed" | "empty_input";
	  };
const zItemType = z.enum([
	"task",
	"event",
	"deadline",
	"payment",
	"form",
	"pickup",
	"bring",
	"other",
]);
const zActionability = z.enum(["action", "fyi"]);
const zEditableItemPatch = z.object({
	actionability: zActionability.optional(),
	type: zItemType.optional(),
	title: z.string().optional(),
	summary: z.string().nullable().optional(),
	location: z.string().nullable().optional(),
	ownerUserId: z.string().nullable().optional(),
	dueAt: z.number().nullable().optional(),
	startAt: z.number().nullable().optional(),
	endAt: z.number().nullable().optional(),
	allDay: z.boolean().nullable().optional(),
});
const zReadableStatus = z.enum(["new", "active", "done", "dismissed"]);

function getPositiveIntEnv(name: string, fallback: number): number {
	const raw = process.env[name];
	if (!raw) return fallback;
	const parsed = Number(raw);
	return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function getAssistantModelName() {
	// Priority: explicit assistant model → shared OpenRouter model → code default.
	return (
		process.env.ASSISTANT_MODEL ??
		process.env.OPENROUTER_MODEL ??
		DEFAULT_ASSISTANT_MODEL
	);
}

function getAssistantMaxSteps() {
	return getPositiveIntEnv("ASSISTANT_MAX_STEPS", DEFAULT_ASSISTANT_MAX_STEPS);
}

function getAssistantMaxOutputTokens() {
	return getPositiveIntEnv(
		"ASSISTANT_MAX_OUTPUT_TOKENS",
		DEFAULT_ASSISTANT_MAX_OUTPUT_TOKENS,
	);
}

function getAssistantProposalTtlMs() {
	return getPositiveIntEnv(
		"ASSISTANT_PROPOSAL_TTL_MS",
		DEFAULT_ASSISTANT_PROPOSAL_TTL_MS,
	);
}

// Context window the agent replays to the model each turn. Centralized here so
// every call (streamText, future generateText) inherits the same policy from the
// Agent constructor.
//
// excludeToolMessages: drop past tool results from context. The model still sees
// the conversation, but stale serialized item lists never replay — forcing a
// fresh tool read for any current count (which the system prompt already demands).
//
// To add keyword recall of older messages later, this is the one-line change:
// add `searchOptions: { textSearch: true, limit: 5 }`. Keep excludeToolMessages
// true so search only resurfaces prose, never stale tool dumps. vectorSearch
// additionally requires an embeddingModel on the Agent constructor — see notes.
function getAssistantContextOptions(): ContextOptions {
	return {
		recentMessages: getPositiveIntEnv(
			"ASSISTANT_RECENT_MESSAGES",
			DEFAULT_ASSISTANT_RECENT_MESSAGES,
		),
		excludeToolMessages: true,
	};
}

function getOpenRouterLanguageModel() {
	const openrouter = createOpenRouter({
		apiKey: process.env.OPENROUTER_API_KEY,
		baseURL: process.env.OPENROUTER_BASE_URL ?? DEFAULT_ASSISTANT_BASE_URL,
		appName: "Solenne",
		appUrl: process.env.SITE_URL,
	});
	return openrouter.chat(getAssistantModelName());
}

function getAssistantAgent(): Agent<object, ToolSet> {
	return new Agent(components.agent, {
		name: ASSISTANT_NAME,
		languageModel: getOpenRouterLanguageModel(),
		instructions: [
			"You are Solenne, a careful assistant for family logistics.",
			"Use tools to inspect household planning state before answering questions about items.",
			"Relative due-date questions are supported by listItems: for 'What's overdue?' call listItems with due='overdue'; for 'due soon' or 'next few days' call listItems with due='next_few_days'. The server resolves these filters with the current time, so never refuse overdue or due-soon requests for lack of date comparison. For other relative ranges, call resolveItemTiming first, then use listItems dateFrom/dateTo filters.",
			"Ownership questions are supported by listItems: for 'What's unassigned?' call listItems with assignee='unassigned'; for 'What's on my plate?' / 'What's assigned to me?' call listItems with assignee='me'. For 'who has nothing assigned?' call listAssignmentSummary. Report counts and titles directly from tool results — never infer ownership by scanning an unfiltered list, and never claim there are no unassigned items without first calling assignee='unassigned'.",
			// Vocabulary: two distinct datasets the user can ask about.
			"VOCABULARY: The 'review queue' (also 'items to review', 'suggestions to review', or what is 'waiting in my inbox to approve') means unapproved AI-extracted candidates — read these with listReviewQueue. Confirmed 'items', 'tasks', 'events', and the statuses 'new'/'active'/'done' live in a separate dataset — read these with listItems. These are different things: never present items as the review queue or the review queue as items.",
			// Anti-substitution: do not answer about a different dataset than asked.
			"If the user asks about something no tool can retrieve, say you cannot access it and state what you can show instead. Never silently answer using a different dataset than the one requested.",
			"Counts and lists must reflect only confirmed, stored state from tool results — do not include not-yet-confirmed proposals in counts unless the user asks about pending proposals.",
			"Never claim that a write has happened unless a user has confirmed a proposal.",
			"For create, update, assign, status, dismiss, restore, and bulk item requests, create proposals and explain that the user must confirm them. Treat user phrases like delete/remove as dismiss/remove from active views, not permanent deletion.",
			"When a create request also names who an item is for (e.g. 'add X and assign it to me' or 'for Dad'), resolve the person with listHouseholdMembers and pass their userId as createItemsFromText's ownerUserId in the SAME step — do not create the item unassigned and rely on a separate assign. 'Me'/'I'/'my' means the current user (the thread owner). Split into multiple createItemsFromText calls when different items go to different owners.",
			"For bulk requests, first call listItems with the narrowest matching filters. Only pass explicit itemIds returned by the tool to a bulk proposal. If listItems says hasMore/truncated, ask the user to narrow the request instead of claiming the change covers all matching items.",
			"When the user asks to change something they just proposed but have NOT confirmed yet (e.g. they created an item, then say 'now assign that to me' or 'change the date on it'), that item exists only as a pending proposal and will NOT be in listItems. Call listPendingProposals to find it, then revisePendingProposal to assign or edit it. For multi-item create proposals, use draftIndexes when the user refers to only one/some drafts. Do NOT call assignItem/updateItem in this case — they require a confirmed item and will fail with 'Item not found'.",
			"If the user explicitly confirms or rejects a pending proposal in chat (yes, confirm that, cancel it, reject all), call listPendingProposals and then confirmPendingProposal or rejectPendingProposal. Only do this for clearly pending proposals in the current thread.",
			"Keep responses concise and specific. Do not reveal internal ids unless they are needed for the UI payload.",
		].join(" "),
		tools: itemTools,
		contextOptions: getAssistantContextOptions(),
		stopWhen: stepCountIs(getAssistantMaxSteps()),
		callSettings: {
			temperature: 0.2,
			maxOutputTokens: getAssistantMaxOutputTokens(),
		},
		usageHandler: async (ctx, args) => {
			if (!args.threadId) return;
			await ctx.runMutation(internal.assistant.recordAssistantUsageEvent, {
				componentThreadId: args.threadId,
				provider: args.provider,
				model: args.model,
				inputTokens: args.usage.inputTokens,
				outputTokens: args.usage.outputTokens,
				totalTokens: args.usage.totalTokens,
			});
		},
	});
}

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

function getAssistantThreadTitle(household: Doc<"households"> | null) {
	return household ? `Solenne - ${household.name}` : "Solenne";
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

async function requireAssignableOwner(
	ctx: MutationCtx,
	householdId: Id<"households">,
	ownerUserId: Id<"users"> | undefined,
) {
	if (!ownerUserId) return;
	const membership = await ctx.db
		.query("householdMembers")
		.withIndex("by_householdId_and_userId", (q) =>
			q.eq("householdId", householdId).eq("userId", ownerUserId),
		)
		.unique();
	if (!membership || membership.status !== "active") {
		throw new ConvexError("Owner must be an active household member");
	}
}

function itemToEditableFields(item: Doc<"items">): EditableItemFields {
	return {
		actionability: normalizeActionability(item.actionability),
		type: item.type,
		title: item.title,
		summary: item.summary ?? null,
		location: item.location ?? null,
		ownerUserId: item.ownerUserId ?? null,
		dueAt: item.dueAt ?? null,
		startAt: item.startAt ?? null,
		endAt: item.endAt ?? null,
		allDay: item.allDay ?? null,
	};
}

function mergeEditableFields(
	base: EditableItemFields,
	patch: EditableItemPatch,
): EditableItemFields {
	return {
		...base,
		...patch,
		ownerUserId:
			patch.ownerUserId === undefined ? base.ownerUserId : patch.ownerUserId,
	};
}

function normalizeDraftItem(value: DraftItem): DraftItem {
	return {
		...value,
		summary: value.summary ?? null,
		location: value.location ?? null,
		ownerUserId: value.ownerUserId ?? null,
		dueAt: value.dueAt ?? null,
		startAt: value.startAt ?? null,
		endAt: value.endAt ?? null,
		allDay: value.allDay ?? null,
		confidenceScore: value.confidenceScore ?? null,
		ambiguousTimingText: value.ambiguousTimingText ?? null,
		evidenceText: value.evidenceText ?? null,
	};
}

function getProposalExpiry(now: number) {
	return now + getAssistantProposalTtlMs();
}

function getComponentMessageId(value: string | undefined) {
	return value ?? "unknown";
}

function proposalSummary(kind: AssistantProposal["kind"], count = 1) {
	if (kind === "createItems") {
		return count === 1
			? "Created a pending proposal to add 1 item."
			: `Created a pending proposal to add ${count} items.`;
	}
	if (kind === "updateItem")
		return "Created a pending proposal to update the item.";
	if (kind === "setStatus")
		return "Created a pending proposal to change item status.";
	if (kind === "assign")
		return "Created a pending proposal to change item ownership.";
	if (kind === "dismiss")
		return "Created a pending proposal to dismiss the item.";
	if (kind === "bulkItemAction") {
		return count === 1
			? "Created a pending proposal to update 1 item."
			: `Created a pending proposal to update ${count} items.`;
	}
	return count === 1
		? "Created a pending proposal to restore 1 item."
		: `Created a pending proposal to restore ${count} items.`;
}

async function proposalAppliedAcknowledgement(
	ctx: MutationCtx,
	proposal: AssistantProposal,
	resultItemIds: Id<"items">[],
	editedPayload: unknown,
) {
	if (proposal.kind === "createItems") {
		const payload = readCreateItemsPayload(editedPayload ?? proposal.payload);
		const count = resultItemIds.length || payload.drafts.length;
		const titleSummary = formatTitleSummary(
			payload.drafts.map((draft) => draft.title),
		);
		return titleSummary
			? `Done — I added ${count} item${count === 1 ? "" : "s"}: ${titleSummary}.`
			: `Done — I added ${count} item${count === 1 ? "" : "s"}.`;
	}
	if (proposal.kind === "bulkItemAction") {
		const payload = readBulkItemPayload(proposal.payload);
		const count = resultItemIds.length || payload.itemIds.length;
		return `Done — I ${bulkOperationPastTense(payload)} ${count} item${count === 1 ? "" : "s"}.`;
	}
	if (proposal.kind === "restoreItems") {
		const payload = readRestoreItemsPayload(proposal.payload);
		const count = resultItemIds.length || payload.itemIds.length;
		return `Done — I restored ${count} item${count === 1 ? "" : "s"}.`;
	}
	return proposalAppliedAcknowledgementForItem(
		ctx,
		proposal,
		resultItemIds[0],
		editedPayload,
	);
}

async function proposalAppliedAcknowledgementForItem(
	ctx: MutationCtx,
	proposal: AssistantProposal,
	itemId: Id<"items"> | undefined,
	editedPayload: unknown,
) {
	const itemTitle = await getItemTitleForAcknowledgement(ctx, itemId);
	const itemLabel = itemTitle ? `the item "${itemTitle}"` : "the item";

	if (proposal.kind === "updateItem") {
		const payload = readUpdateItemPayload(proposal.payload, editedPayload);
		const fieldSummary = formatFieldSummary(Object.keys(payload.fields));
		return fieldSummary
			? `Done — I updated ${itemLabel}: ${fieldSummary}.`
			: `Done — I updated ${itemLabel}.`;
	}
	if (proposal.kind === "setStatus") {
		const payload = readSetStatusPayload(editedPayload ?? proposal.payload);
		return `Done — I marked ${itemLabel} as ${payload.status}.`;
	}
	if (proposal.kind === "assign") {
		const payload = readAssignPayload(editedPayload ?? proposal.payload);
		return payload.ownerUserId
			? `Done — I assigned ${itemLabel}.`
			: `Done — I unassigned ${itemLabel}.`;
	}
	return `Done — I dismissed ${itemLabel}.`;
}

function bulkOperationPastTense(payload: BulkItemPayload) {
	if (payload.operation === "assign") {
		return payload.ownerUserId ? "assigned" : "unassigned";
	}
	if (payload.operation === "setStatus") {
		return payload.status ? `marked as ${payload.status}` : "updated";
	}
	if (payload.operation === "dismiss") return "dismissed";
	return "updated";
}

async function getItemTitleForAcknowledgement(
	ctx: MutationCtx,
	itemId: Id<"items"> | undefined,
) {
	if (!itemId) return null;
	const item = await ctx.db.get(itemId);
	return item ? cleanSummaryText(item.title) : null;
}

function formatTitleSummary(titles: string[]) {
	return formatNaturalList(
		titles
			.map(cleanSummaryText)
			.filter((title): title is string => Boolean(title))
			.map((title) => `"${title}"`),
	);
}

function formatFieldSummary(fields: string[]) {
	return formatNaturalList(
		fields
			.map((field) => EDITABLE_FIELD_LABELS[field] ?? field)
			.map(cleanSummaryText)
			.filter((field): field is string => Boolean(field)),
	);
}

function formatNaturalList(values: string[], limit = 3) {
	if (values.length === 0) return null;
	const visible = values.slice(0, limit);
	const remaining = values.length - visible.length;
	const parts = remaining > 0 ? [...visible, `${remaining} more`] : visible;
	if (parts.length === 1) return parts[0];
	if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
	return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

function cleanSummaryText(value: unknown) {
	if (typeof value !== "string") return null;
	const cleaned = value.trim().replace(/\s+/g, " ");
	return cleaned.length > 0 ? cleaned : null;
}

const EDITABLE_FIELD_LABELS: Record<string, string> = {
	actionability: "actionability",
	type: "type",
	title: "title",
	summary: "summary",
	location: "location",
	ownerUserId: "owner",
	dueAt: "due date",
	startAt: "start time",
	endAt: "end time",
	allDay: "all-day setting",
};

function getDateKey(timestamp: number, timezone: string) {
	try {
		return new Intl.DateTimeFormat("en-CA", {
			timeZone: timezone,
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
		}).format(new Date(timestamp));
	} catch {
		return new Intl.DateTimeFormat("en-CA", {
			timeZone: "UTC",
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
		}).format(new Date(timestamp));
	}
}

function getWindowKeys(
	window: "today" | "this_week" | undefined,
	now: number,
	timezone: string,
) {
	if (!window) return null;
	if (window === "today") return new Set([getDateKey(now, timezone)]);
	const keys = new Set<string>();
	for (let offset = 0; offset < 7; offset += 1) {
		keys.add(getDateKey(now + offset * DAY_MS, timezone));
	}
	return keys;
}

function getItemWindowTimestamp(item: Doc<"items">) {
	return item.startAt ?? item.dueAt ?? item.primaryDateAt;
}

function isOpenActionItem(item: Doc<"items">) {
	return (
		(item.status === "new" || item.status === "active") &&
		normalizeActionability(item.actionability) === "action"
	);
}

// Single source of truth for "unassigned" — an open, actionable item with no
// owner. Both suggestChips (the chip count) and listItemsForTool (what the
// assistant reads to answer "What's unassigned?") use this so the chip and the
// agent's reply can never disagree.
function isUnassignedActionItem(item: Doc<"items">) {
	return isOpenActionItem(item) && !item.ownerUserId;
}

function isOverdueItem(item: Doc<"items">, now: number) {
	return typeof item.dueAt === "number" && item.dueAt < now;
}

function isDueSoonItem(item: Doc<"items">, now: number) {
	return (
		typeof item.dueAt === "number" &&
		item.dueAt >= now &&
		item.dueAt <= now + ASSISTANT_DUE_SOON_DAYS * DAY_MS
	);
}

function serializeToolItem(item: Doc<"items">, now: number) {
	return {
		_id: item._id,
		createdAt: item.createdAt,
		updatedAt: item.updatedAt,
		title: item.title,
		summary: item.summary,
		location: item.location,
		type: item.type,
		actionability: normalizeActionability(item.actionability),
		status: item.status,
		ownerUserId: item.ownerUserId,
		primaryDateAt: item.primaryDateAt,
		dueAt: item.dueAt,
		startAt: item.startAt,
		endAt: item.endAt,
		allDay: item.allDay,
		isOverdue: isOverdueItem(item, now),
		isDueSoon: isDueSoonItem(item, now),
	};
}

function getListItemDate(
	item: Doc<"items">,
	dateField: "primary" | "due" | "start" | undefined,
) {
	if (dateField === "due") return item.dueAt;
	if (dateField === "start") return item.startAt;
	return getItemWindowTimestamp(item);
}

function itemMatchesText(item: Doc<"items">, query: string | undefined) {
	const text = cleanSummaryText(query);
	if (!text) return true;
	const needle = text.toLowerCase();
	const haystack = [item.title, item.summary, item.location, item.evidenceText]
		.filter((value): value is string => typeof value === "string")
		.join(" ")
		.toLowerCase();
	return haystack.includes(needle);
}

function compareToolItems(
	sort: "date_asc" | "date_desc" | "created_desc" | "created_asc" | "title_asc",
	dateField: "primary" | "due" | "start" | undefined,
) {
	return (a: Doc<"items">, b: Doc<"items">) => {
		if (sort === "title_asc") return a.title.localeCompare(b.title);
		if (sort === "created_asc") return a.createdAt - b.createdAt;
		if (sort === "created_desc") return b.createdAt - a.createdAt;
		const aDate = getListItemDate(a, dateField) ?? Number.MAX_SAFE_INTEGER;
		const bDate = getListItemDate(b, dateField) ?? Number.MAX_SAFE_INTEGER;
		return sort === "date_desc" ? bDate - aDate : aDate - bDate;
	};
}

function serializeToolItemEvent(event: Doc<"itemEvents">) {
	return {
		_id: event._id,
		itemId: event.itemId,
		actorUserId: event.actorUserId,
		eventType: event.eventType,
		summary: event.summary,
		data: event.data,
		createdAt: event.createdAt,
	};
}

async function listPendingProposalDocs(
	ctx: QueryCtx,
	threadId: Id<"assistantThreads">,
	now: number,
) {
	const proposals = await ctx.db
		.query("assistantProposals")
		.withIndex("by_threadId", (q) => q.eq("threadId", threadId))
		.take(100);
	return proposals
		.filter(
			(proposal) => proposal.status === "pending" && proposal.expiresAt > now,
		)
		.map(serializeProposal);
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
		const visibleThreads = [];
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
	prompt: string;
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
		prompt: "What's due this week?",
		tone: "read",
		intent: "thisWeek",
	},
	{
		id: "fb-mine",
		label: "What's assigned to me?",
		prompt: "What's assigned to me?",
		tone: "read",
		intent: "assignedToMe",
	},
	{
		id: "fb-add",
		label: "Add: pay school fees Friday",
		prompt: "Add: pay school fees Friday",
		tone: "write",
		intent: "addItem",
	},
	{
		id: "fb-move",
		label: "Move dentist to Friday",
		prompt: "Move dentist to Friday",
		tone: "write",
		intent: "reschedule",
	},
];

const suggestPrimaryDate = (item: Doc<"items">): number | undefined =>
	item.dueAt ?? item.startAt;

// Data-aware starter/follow-up chips for the Ask surface (PRD §9.4). Reads the
// household's open items and derives the most relevant prompts (overdue, due
// soon, unassigned, assigned to me, this week), prioritized and capped, then
// padded with canned fallbacks so both modes are always represented.
export const suggestChips = query({
	args: { householdId: v.id("households") },
	returns: v.object({
		chips: v.array(
			v.object({
				id: v.string(),
				label: v.string(),
				prompt: v.string(),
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
		const seenPrompts = new Set<string>();
		const push = (chip: SuggestedChip) => {
			if (chips.length >= SUGGEST_CHIP_LIMIT) return;
			const key = chip.prompt.trim().toLowerCase();
			if (seenPrompts.has(key)) return;
			seenPrompts.add(key);
			chips.push(chip);
		};
		const shortTitle = (item: Doc<"items">): string | null => {
			const title = item.title.trim();
			return title.length > 0 && title.length <= SUGGEST_TITLE_MAX
				? title
				: null;
		};

		if (overdue.length > 0) {
			push({
				id: "overdue",
				label:
					overdue.length === 1
						? "1 thing is overdue"
						: `${overdue.length} things are overdue`,
				prompt: "What's overdue?",
				tone: "read",
				intent: "overdue",
			});
		}
		if (dueSoon.length > 0) {
			const title = shortTitle(dueSoon[0]);
			push({
				id: "dueSoon",
				label: title ? `Is "${title}" coming up?` : "What's due soon?",
				prompt: "What's due in the next few days?",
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
							label: `Assign "${title}"`,
							prompt: `Assign "${title}" to me`,
							tone: "write",
							intent: "unassigned",
						}
					: {
							id: "unassigned",
							label: "1 thing is unassigned",
							prompt: "What's unassigned?",
							tone: "read",
							intent: "unassigned",
						},
			);
		} else if (unassigned.length > 1) {
			push({
				id: "unassigned",
				label: `${unassigned.length} things are unassigned`,
				prompt: "What's unassigned?",
				tone: "read",
				intent: "unassigned",
			});
		}
		if (assignedToMe.length > 0) {
			push({
				id: "mine",
				label: "What's on my plate?",
				prompt: "What's assigned to me?",
				tone: "read",
				intent: "assignedToMe",
			});
		}
		if (thisWeek.length > 0) {
			push({
				id: "week",
				label: "This week at a glance",
				prompt: "What's happening this week?",
				tone: "read",
				intent: "thisWeek",
			});
		}

		for (const fallback of SUGGEST_CHIP_FALLBACKS) push(fallback);

		return { chips: chips.slice(0, SUGGEST_CHIP_LIMIT) };
	},
});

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

		const opKey = `chatTurn:${args.threadId}:${args.requestId}`;
		const reservation: { reserved: boolean; meter: Meter } =
			await ctx.runMutation(internal.ai_usage.reserve, {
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
			return {
				status: "capped",
				meter: reservation.meter,
				pendingProposals,
			};
		}

		const generationStartedAt = Date.now();
		try {
			const agent: Agent<object, ToolSet> = getAssistantAgent();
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
				},
				{ saveStreamDeltas: true },
			);
			const [finalText, totalUsage] = await Promise.all([
				result.text,
				result.totalUsage,
			]);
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
			const assistantMessage = result.savedMessages?.find(
				(message) => message.message?.role === "assistant",
			);
			const messageId = assistantMessage?._id ?? null;
			await ctx.runMutation(internal.assistant.recordCompletedTurn, {
				threadId: args.threadId,
				userId: thread.userId,
				householdId: thread.householdId,
				requestId: args.requestId,
				text: finalText,
				messageId,
			});
			const pendingProposals: unknown[] = await ctx.runQuery(
				internal.assistant.listPendingProposalsForAction,
				{ threadId: args.threadId },
			);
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
		const proposals = await ctx.db
			.query("assistantProposals")
			.withIndex("by_threadId", (q) => q.eq("threadId", args.threadId))
			.collect();
		for (const proposal of proposals) {
			await ctx.db.delete(proposal._id);
		}
		const turns = await ctx.db
			.query("assistantTurns")
			.withIndex("by_threadId_and_requestId", (q) =>
				q.eq("threadId", args.threadId),
			)
			.collect();
		for (const turn of turns) {
			await ctx.db.delete(turn._id);
		}
		await ctx.db.delete(thread._id);
		return null;
	},
});

async function requireProposalForCurrentUser(
	ctx: MutationCtx,
	proposalId: Id<"assistantProposals">,
) {
	const proposal = await ctx.db.get(proposalId);
	if (!proposal) throw new ConvexError("Proposal not found");
	const membership = await requireHouseholdMember(ctx, proposal.householdId);
	if (
		membership.status !== "active" ||
		membership.userId !== proposal.actorUserId
	) {
		throw new ConvexError("Proposal belongs to another user");
	}
	return proposal;
}

async function confirmProposalForUser(
	ctx: MutationCtx,
	proposal: AssistantProposal,
	args: {
		editedPayload?: unknown;
		saveAcknowledgement: boolean;
	},
) {
	if (proposal.status === "applied") {
		return {
			status: "applied" as const,
			resultItemIds: proposal.resultItemIds ?? [],
			acknowledgement: null,
		};
	}
	if (proposal.status === "rejected") {
		return {
			status: "rejected" as const,
			resultItemIds: [],
			acknowledgement: null,
		};
	}
	if (proposal.status === "expired" || proposal.expiresAt <= Date.now()) {
		if (proposal.status === "pending") {
			await ctx.db.patch(proposal._id, {
				status: "expired",
				expiredAt: Date.now(),
			});
		}
		return {
			status: "expired" as const,
			resultItemIds: [],
			acknowledgement: null,
		};
	}
	if (proposal.status !== "pending") {
		return {
			status: proposal.status,
			resultItemIds: [],
			acknowledgement: null,
		};
	}

	const resultItemIds = await applyProposal(ctx, proposal, args.editedPayload);
	await ctx.db.patch(proposal._id, {
		status: "applied",
		appliedAt: Date.now(),
		resultItemIds,
	});
	const acknowledgement = await proposalAppliedAcknowledgement(
		ctx,
		proposal,
		resultItemIds,
		args.editedPayload,
	);
	if (args.saveAcknowledgement) {
		await saveAgentMessage(ctx, components.agent, {
			threadId: proposal.componentThreadId,
			userId: proposal.actorUserId,
			agentName: ASSISTANT_NAME,
			message: {
				role: "assistant",
				content: acknowledgement,
			},
		});
	}
	return { status: "applied" as const, resultItemIds, acknowledgement };
}

async function rejectProposalForUser(
	ctx: MutationCtx,
	proposal: AssistantProposal,
): Promise<{ status: AssistantProposal["status"] }> {
	if (proposal.status === "pending") {
		await ctx.db.patch(proposal._id, {
			status: "rejected",
			rejectedAt: Date.now(),
		});
		return { status: "rejected" as const };
	}
	return { status: proposal.status };
}

async function applyProposal(
	ctx: MutationCtx,
	proposal: AssistantProposal,
	editedPayload: unknown,
) {
	if (proposal.kind === "createItems") {
		const payload = readCreateItemsPayload(editedPayload ?? proposal.payload);
		const resultItemIds: Id<"items">[] = [];
		for (const draft of payload.drafts) {
			const fields = normalizeDraftItem(draft);
			await requireAssignableOwner(
				ctx,
				proposal.householdId,
				fields.ownerUserId ?? undefined,
			);
			const { itemId } = await applyCreateItem(ctx, {
				householdId: proposal.householdId,
				actorUserId: proposal.actorUserId,
				fields,
				origin: "ai",
				createdVia: "assistant",
				confidenceScore: fields.confidenceScore ?? undefined,
				evidenceText: fields.evidenceText ?? undefined,
				eventSummary: "Created from assistant",
				eventData: {
					createdVia: "assistant",
					proposalId: proposal._id,
					...(fields.requiresReview ? { requiresReview: "true" } : {}),
					...(fields.ambiguousTimingText
						? { ambiguousTimingText: fields.ambiguousTimingText }
						: {}),
				},
			});
			resultItemIds.push(itemId);
		}
		return resultItemIds;
	}

	if (proposal.kind === "updateItem") {
		const payload = readUpdateItemPayload(proposal.payload, editedPayload);
		const item = await requireProposalItem(ctx, payload.itemId, proposal);
		const fields = mergeEditableFields(
			itemToEditableFields(item),
			payload.fields,
		);
		await requireAssignableOwner(
			ctx,
			proposal.householdId,
			fields.ownerUserId ?? undefined,
		);
		const { itemId } = await applyUpdateItem(ctx, {
			item,
			itemId: payload.itemId,
			actorUserId: proposal.actorUserId,
			fields,
		});
		return [itemId];
	}

	if (proposal.kind === "setStatus") {
		const payload = readSetStatusPayload(editedPayload ?? proposal.payload);
		const item = await requireProposalItem(ctx, payload.itemId, proposal);
		const { itemId } = await applySetStatus(ctx, {
			item,
			itemId: payload.itemId,
			actorUserId: proposal.actorUserId,
			status: payload.status,
		});
		return [itemId];
	}

	if (proposal.kind === "assign") {
		const payload = readAssignPayload(editedPayload ?? proposal.payload);
		const item = await requireProposalItem(ctx, payload.itemId, proposal);
		await requireAssignableOwner(
			ctx,
			proposal.householdId,
			payload.ownerUserId ?? undefined,
		);
		const { itemId } = await applyAssign(ctx, {
			item,
			itemId: payload.itemId,
			actorUserId: proposal.actorUserId,
			ownerUserId: payload.ownerUserId,
		});
		return [itemId];
	}

	if (proposal.kind === "bulkItemAction") {
		// Bulk cards are not editable; apply exactly the reviewed target set.
		const payload = readBulkItemPayload(proposal.payload);
		if (payload.operation === "assign") {
			await requireAssignableOwner(
				ctx,
				proposal.householdId,
				payload.ownerUserId ?? undefined,
			);
		}
		const resultItemIds: Id<"items">[] = [];
		for (const itemId of payload.itemIds) {
			const item = await requireProposalItem(ctx, itemId, proposal);
			if (payload.operation === "assign") {
				const result = await applyAssign(ctx, {
					item,
					itemId,
					actorUserId: proposal.actorUserId,
					ownerUserId: payload.ownerUserId ?? null,
				});
				resultItemIds.push(result.itemId);
			} else if (payload.operation === "setStatus") {
				if (!payload.status) {
					throw new ConvexError("Bulk status proposal is missing a status");
				}
				const result = await applySetStatus(ctx, {
					item,
					itemId,
					actorUserId: proposal.actorUserId,
					status: payload.status,
				});
				resultItemIds.push(result.itemId);
			} else if (payload.operation === "dismiss") {
				const result = await applyDismiss(ctx, {
					item,
					itemId,
					actorUserId: proposal.actorUserId,
				});
				resultItemIds.push(result.itemId);
			} else {
				const fields = mergeEditableFields(
					itemToEditableFields(item),
					payload.fields ?? {},
				);
				await requireAssignableOwner(
					ctx,
					proposal.householdId,
					fields.ownerUserId ?? undefined,
				);
				const result = await applyUpdateItem(ctx, {
					item,
					itemId,
					actorUserId: proposal.actorUserId,
					fields,
				});
				resultItemIds.push(result.itemId);
			}
		}
		return resultItemIds;
	}

	if (proposal.kind === "restoreItems") {
		// Restore cards are not editable; apply exactly the reviewed target set.
		const payload = readRestoreItemsPayload(proposal.payload);
		const resultItemIds: Id<"items">[] = [];
		for (const itemId of payload.itemIds) {
			const item = await requireProposalItem(ctx, itemId, proposal);
			const result = await applyRestore(ctx, {
				item,
				itemId,
				actorUserId: proposal.actorUserId,
				status: payload.status,
			});
			resultItemIds.push(result.itemId);
		}
		return resultItemIds;
	}

	const payload = readDismissPayload(editedPayload ?? proposal.payload);
	const item = await requireProposalItem(ctx, payload.itemId, proposal);
	const { itemId } = await applyDismiss(ctx, {
		item,
		itemId: payload.itemId,
		actorUserId: proposal.actorUserId,
	});
	return [itemId];
}

async function requireProposalItem(
	ctx: MutationCtx,
	itemId: Id<"items">,
	proposal: AssistantProposal,
) {
	const item = await ctx.db.get(itemId);
	if (!item) throw new ConvexError("Item not found");
	if (item.householdId !== proposal.householdId) {
		throw new ConvexError("Item belongs to another household");
	}
	return item;
}

function readCreateItemsPayload(value: unknown): { drafts: DraftItem[] } {
	if (
		typeof value !== "object" ||
		value === null ||
		!("drafts" in value) ||
		!Array.isArray((value as { drafts: unknown }).drafts)
	) {
		throw new ConvexError("Invalid create-items proposal payload");
	}
	return {
		drafts: (value as { drafts: DraftItem[] }).drafts.map(normalizeDraftItem),
	};
}

function readUpdateItemPayload(
	payload: unknown,
	editedPayload: unknown,
): { itemId: Id<"items">; fields: EditableItemPatch } {
	const base = payload as {
		itemId?: Id<"items">;
		fields?: EditableItemPatch;
	};
	if (!base.itemId) throw new ConvexError("Invalid update proposal payload");
	const edited = editedPayload as { fields?: EditableItemPatch } | undefined;
	return {
		itemId: base.itemId,
		fields: edited?.fields ?? base.fields ?? {},
	};
}

function readSetStatusPayload(value: unknown): {
	itemId: Id<"items">;
	status: "new" | "active" | "done";
} {
	const payload = value as {
		itemId?: Id<"items">;
		status?: "new" | "active" | "done";
	};
	if (!payload.itemId || !payload.status) {
		throw new ConvexError("Invalid set-status proposal payload");
	}
	return { itemId: payload.itemId, status: payload.status };
}

function readAssignPayload(value: unknown): {
	itemId: Id<"items">;
	ownerUserId: Id<"users"> | null;
} {
	const payload = value as {
		itemId?: Id<"items">;
		ownerUserId?: Id<"users"> | null;
	};
	if (!payload.itemId) throw new ConvexError("Invalid assign proposal payload");
	return {
		itemId: payload.itemId,
		ownerUserId: payload.ownerUserId ?? null,
	};
}

function readDismissPayload(value: unknown): { itemId: Id<"items"> } {
	const payload = value as { itemId?: Id<"items"> };
	if (!payload.itemId)
		throw new ConvexError("Invalid dismiss proposal payload");
	return { itemId: payload.itemId };
}

function readBulkItemPayload(value: unknown): BulkItemPayload {
	const payload = value as Partial<BulkItemPayload> | null;
	if (!payload) throw new ConvexError("Invalid bulk item proposal payload");
	if (
		!payload.operation ||
		!Array.isArray(payload.itemIds) ||
		payload.itemIds.length === 0 ||
		payload.itemIds.length > ASSISTANT_BULK_ITEM_LIMIT
	) {
		throw new ConvexError("Invalid bulk item proposal payload");
	}
	if (payload.operation === "setStatus" && !payload.status) {
		throw new ConvexError("Invalid bulk status proposal payload");
	}
	if (
		payload.operation === "updateFields" &&
		(!payload.fields || Object.keys(payload.fields).length === 0)
	) {
		throw new ConvexError("Invalid bulk update proposal payload");
	}
	return {
		operation: payload.operation,
		itemIds: payload.itemIds,
		ownerUserId: payload.ownerUserId ?? null,
		status: payload.status,
		fields: payload.fields,
		preview: Array.isArray(payload.preview) ? payload.preview : [],
	};
}

function readRestoreItemsPayload(value: unknown): RestoreItemsPayload {
	const payload = value as Partial<RestoreItemsPayload> | null;
	if (
		!payload ||
		!Array.isArray(payload.itemIds) ||
		payload.itemIds.length === 0 ||
		payload.itemIds.length > ASSISTANT_BULK_ITEM_LIMIT
	) {
		throw new ConvexError("Invalid restore proposal payload");
	}
	return {
		itemIds: payload.itemIds,
		status: payload.status ?? "new",
		preview: Array.isArray(payload.preview) ? payload.preview : [],
	};
}

function assertBulkItemLimit(itemIds: Id<"items">[]) {
	if (itemIds.length === 0) throw new ConvexError("Choose at least one item");
	if (itemIds.length > ASSISTANT_BULK_ITEM_LIMIT) {
		throw new ConvexError(
			`Bulk proposals can include at most ${ASSISTANT_BULK_ITEM_LIMIT} items; narrow the request first.`,
		);
	}
}

async function loadProposalItemsForPreview(
	ctx: MutationCtx,
	householdId: Id<"households">,
	itemIds: Id<"items">[],
) {
	assertBulkItemLimit(itemIds);
	const items: Doc<"items">[] = [];
	for (const itemId of itemIds) {
		const item = await ctx.db.get(itemId);
		if (!item || item.householdId !== householdId) {
			throw new ConvexError("Item not found");
		}
		items.push(item);
	}
	return items;
}

function itemPreview(items: Doc<"items">[]) {
	return items.map((item) => ({
		itemId: item._id,
		title: item.title,
	}));
}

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

// Compact, model-facing view of a pending proposal. Surfaces the editable bits
// the assistant needs to resolve "it"/"that" and revise the proposal — for
// create proposals the item doesn't exist yet, so this is the ONLY handle on it.
function describePendingProposalForTool(proposal: AssistantProposal) {
	const base = {
		proposalId: proposal._id,
		kind: proposal.kind,
		createdAt: proposal.createdAt,
		expiresAt: proposal.expiresAt,
	};
	if (proposal.kind === "createItems") {
		const { drafts } = readCreateItemsPayload(proposal.payload);
		return {
			...base,
			drafts: drafts.map((draft, draftIndex) => ({
				draftIndex,
				title: draft.title,
				summary: draft.summary,
				location: draft.location,
				type: draft.type,
				actionability: draft.actionability,
				ownerUserId: draft.ownerUserId ?? null,
				dueAt: draft.dueAt,
				startAt: draft.startAt,
				endAt: draft.endAt,
				allDay: draft.allDay,
			})),
		};
	}
	if (proposal.kind === "updateItem") {
		const payload = proposal.payload as {
			itemId?: Id<"items">;
			fields?: EditableItemPatch;
		};
		return {
			...base,
			targetItemId: payload.itemId ?? null,
			fields: payload.fields ?? {},
		};
	}
	if (proposal.kind === "assign") {
		const payload = readAssignPayload(proposal.payload);
		return {
			...base,
			targetItemId: payload.itemId,
			ownerUserId: payload.ownerUserId,
		};
	}
	if (proposal.kind === "setStatus") {
		const payload = readSetStatusPayload(proposal.payload);
		return { ...base, targetItemId: payload.itemId, status: payload.status };
	}
	if (proposal.kind === "bulkItemAction") {
		const payload = readBulkItemPayload(proposal.payload);
		return {
			...base,
			operation: payload.operation,
			itemIds: payload.itemIds,
			itemCount: payload.itemIds.length,
			ownerUserId: payload.ownerUserId ?? null,
			status: payload.status ?? null,
			fields: payload.fields ?? {},
			preview: payload.preview,
		};
	}
	if (proposal.kind === "restoreItems") {
		const payload = readRestoreItemsPayload(proposal.payload);
		return {
			...base,
			itemIds: payload.itemIds,
			itemCount: payload.itemIds.length,
			status: payload.status,
			preview: payload.preview,
		};
	}
	const payload = readDismissPayload(proposal.payload);
	return { ...base, targetItemId: payload.itemId };
}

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
		const proposals = await ctx.db
			.query("assistantProposals")
			.withIndex("by_threadId", (q) => q.eq("threadId", thread._id))
			.take(100);
		return proposals
			.filter(
				(proposal) => proposal.status === "pending" && proposal.expiresAt > now,
			)
			.map(describePendingProposalForTool);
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
		const turn = await ctx.db
			.query("assistantTurns")
			.withIndex("by_threadId_and_requestId", (q) =>
				q.eq("threadId", args.threadId).eq("requestId", args.requestId),
			)
			.unique();
		if (!turn) return null;
		return { text: turn.text, messageId: turn.messageId };
	},
});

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
		const existing = await ctx.db
			.query("assistantTurns")
			.withIndex("by_threadId_and_requestId", (q) =>
				q.eq("threadId", args.threadId).eq("requestId", args.requestId),
			)
			.unique();
		if (existing) return null;
		await ctx.db.insert("assistantTurns", {
			threadId: args.threadId,
			userId: args.userId,
			householdId: args.householdId,
			requestId: args.requestId,
			text: args.text,
			messageId: args.messageId,
			createdAt: Date.now(),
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
		const windowKeys = args.due
			? null
			: getWindowKeys(args.window, now, household?.timezone ?? "UTC");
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
					windowKeys.has(getDateKey(timestamp, household?.timezone ?? "UTC"))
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
			.sort(compareToolItems(args.sort ?? "date_asc", dateField));
		const page = filtered.slice(0, limit);
		const hasMore = filtered.length > limit || sourceMayHaveMore;
		return {
			items: page.map((item) => serializeToolItem(item, now)),
			returnedCount: page.length,
			matchedCount: filtered.length,
			limit,
			hasMore,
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
		// The inbox "Review queue" is unapproved AI extraction candidates
		// (status === "pendingReview"), NOT items. See convex/inbox.ts and
		// convex/ingestion.ts:listCandidatesByHousehold.
		const candidates = await ctx.db
			.query("extractionCandidates")
			.withIndex("by_householdId_and_status", (q) =>
				q.eq("householdId", thread.householdId).eq("status", "pendingReview"),
			)
			.order("desc")
			.take(limit);
		return candidates.map((candidate) => ({
			_id: candidate._id,
			title: candidate.title,
			summary: candidate.summary,
			location: candidate.location,
			type: candidate.itemType,
			actionability: normalizeActionability(candidate.actionability),
			requiresReview: candidate.requiresReview,
			confidenceScore: candidate.confidenceScore,
			dueAt: candidate.dueAt,
			startAt: candidate.startAt,
			endAt: candidate.endAt,
			allDay: candidate.allDay,
		}));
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
		return {
			_id: item._id,
			title: item.title,
			summary: item.summary,
			location: item.location,
			type: item.type,
			actionability: normalizeActionability(item.actionability),
			status: item.status,
			ownerUserId: item.ownerUserId,
			dueAt: item.dueAt,
			startAt: item.startAt,
			endAt: item.endAt,
			allDay: item.allDay,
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
		const timing = resolveExtractedCandidateTiming({
			itemType,
			dueText: args.mode === "start" ? undefined : args.text,
			startText: args.mode === "start" ? args.text : undefined,
			receivedAt: Date.now(),
			timezone: household?.timezone ?? "UTC",
			dateFormatPreference: household?.dateFormatPreference ?? null,
			trustRelativeDates: true,
		});
		return {
			itemType,
			text: args.text,
			...timing,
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
		// Reject owners that aren't active members now, rather than letting the
		// proposal preview promise an assignment that fails at confirm time.
		for (const draft of args.drafts) {
			await requireAssignableOwner(
				ctx,
				thread.householdId,
				draft.ownerUserId ?? undefined,
			);
		}
		const now = Date.now();
		const proposalId = await ctx.db.insert("assistantProposals", {
			threadId: thread._id,
			componentThreadId: thread.componentThreadId,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			householdId: thread.householdId,
			actorUserId: thread.userId,
			kind: "createItems",
			payload: {
				text: args.text,
				drafts: args.drafts.map(normalizeDraftItem),
			},
			diff: {
				after: args.drafts.map((draft) => ({
					title: draft.title,
					type: draft.type,
					dueAt: draft.dueAt,
					startAt: draft.startAt,
				})),
			},
			status: "pending",
			expiresAt: getProposalExpiry(now),
			createdAt: now,
		});
		return {
			proposalId,
			summary: proposalSummary("createItems", args.drafts.length),
		};
	},
});

export const createUpdateItemProposalFromTool = internalMutation({
	args: {
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		itemId: v.id("items"),
		fields: v.any(),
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
		const fields = args.fields as EditableItemPatch;
		const before = itemToEditableFields(item);
		const after = mergeEditableFields(before, fields);
		const now = Date.now();
		const proposalId = await ctx.db.insert("assistantProposals", {
			threadId: thread._id,
			componentThreadId: thread.componentThreadId,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			householdId: thread.householdId,
			actorUserId: thread.userId,
			kind: "updateItem",
			targetItemId: args.itemId,
			payload: { itemId: args.itemId, fields },
			diff: { before, after },
			status: "pending",
			expiresAt: getProposalExpiry(now),
			createdAt: now,
		});
		return { proposalId, summary: proposalSummary("updateItem") };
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
	handler: async (ctx, args) => {
		const thread = await requireAssistantThreadByComponentThreadId(
			ctx,
			args.componentThreadId,
		);
		const item = await ctx.db.get(args.itemId);
		if (!item || item.householdId !== thread.householdId) {
			throw new ConvexError("Item not found");
		}
		const now = Date.now();
		const proposalId = await ctx.db.insert("assistantProposals", {
			threadId: thread._id,
			componentThreadId: thread.componentThreadId,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			householdId: thread.householdId,
			actorUserId: thread.userId,
			kind: "setStatus",
			targetItemId: args.itemId,
			payload: { itemId: args.itemId, status: args.status },
			diff: { before: { status: item.status }, after: { status: args.status } },
			status: "pending",
			expiresAt: getProposalExpiry(now),
			createdAt: now,
		});
		return { proposalId, summary: proposalSummary("setStatus") };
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
		const now = Date.now();
		const proposalId = await ctx.db.insert("assistantProposals", {
			threadId: thread._id,
			componentThreadId: thread.componentThreadId,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			householdId: thread.householdId,
			actorUserId: thread.userId,
			kind: "assign",
			targetItemId: args.itemId,
			payload: { itemId: args.itemId, ownerUserId: args.ownerUserId },
			diff: {
				before: { ownerUserId: item.ownerUserId ?? null },
				after: { ownerUserId: args.ownerUserId },
			},
			status: "pending",
			expiresAt: getProposalExpiry(now),
			createdAt: now,
		});
		return { proposalId, summary: proposalSummary("assign") };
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
		const now = Date.now();
		const proposalId = await ctx.db.insert("assistantProposals", {
			threadId: thread._id,
			componentThreadId: thread.componentThreadId,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			householdId: thread.householdId,
			actorUserId: thread.userId,
			kind: "dismiss",
			targetItemId: args.itemId,
			payload: { itemId: args.itemId },
			diff: { before: { status: item.status }, after: { status: "dismissed" } },
			status: "pending",
			expiresAt: getProposalExpiry(now),
			createdAt: now,
		});
		return { proposalId, summary: proposalSummary("dismiss") };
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
		fields: v.optional(v.any()),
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
		const fields = (args.fields ?? {}) as EditableItemPatch;
		if (args.operation === "updateFields" && Object.keys(fields).length === 0) {
			throw new ConvexError("Bulk update proposals require fields");
		}
		if (args.operation === "updateFields" && fields.ownerUserId) {
			await requireAssignableOwner(ctx, thread.householdId, fields.ownerUserId);
		}
		const preview = itemPreview(items);
		const now = Date.now();
		const payload: BulkItemPayload = {
			operation: args.operation,
			itemIds: args.itemIds,
			ownerUserId: args.ownerUserId ?? null,
			status: args.status,
			fields,
			preview,
		};
		const proposalId = await ctx.db.insert("assistantProposals", {
			threadId: thread._id,
			componentThreadId: thread.componentThreadId,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			householdId: thread.householdId,
			actorUserId: thread.userId,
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
			status: "pending",
			expiresAt: getProposalExpiry(now),
			createdAt: now,
		});
		return {
			proposalId,
			summary: proposalSummary("bulkItemAction", args.itemIds.length),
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
		const now = Date.now();
		const payload: RestoreItemsPayload = {
			itemIds: args.itemIds,
			status: restoreStatus,
			preview,
		};
		const proposalId = await ctx.db.insert("assistantProposals", {
			threadId: thread._id,
			componentThreadId: thread.componentThreadId,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			householdId: thread.householdId,
			actorUserId: thread.userId,
			kind: "restoreItems",
			payload,
			diff: {
				before: { items: preview, status: "dismissed" },
				after: { status: restoreStatus },
			},
			status: "pending",
			expiresAt: getProposalExpiry(now),
			createdAt: now,
		});
		return {
			proposalId,
			summary: proposalSummary("restoreItems", args.itemIds.length),
		};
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
		fields: v.optional(v.any()),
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
		if (!ownerProvided && !fieldsProvided) {
			throw new ConvexError("Specify ownerUserId and/or fields to revise.");
		}
		const patch = (args.fields ?? {}) as EditableItemPatch;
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
			const nextDrafts = drafts.map((draft, index) =>
				targetIndexes === null || targetIndexes.has(index)
					? normalizeDraftItem({
							...draft,
							...patch,
							ownerUserId: applyOwner ? nextOwner : (draft.ownerUserId ?? null),
						})
					: draft,
			);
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
			const mergedFields: EditableItemPatch = {
				...(payload.fields ?? {}),
				...patch,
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
			newPayload = { itemId: payload.itemId, ownerUserId: owner };
			newDiff = {
				before: { ownerUserId: item.ownerUserId ?? null },
				after: { ownerUserId: owner },
			};
			targetItemId = payload.itemId;
		} else {
			throw new ConvexError(
				`Cannot revise a ${proposal.kind} proposal. Reject it and create a new one instead.`,
			);
		}

		await ctx.db.patch(proposal._id, { status: "superseded" });
		const newProposalId = await ctx.db.insert("assistantProposals", {
			threadId: thread._id,
			componentThreadId: thread.componentThreadId,
			componentMessageId: args.componentMessageId,
			toolCallId: args.toolCallId,
			householdId: thread.householdId,
			actorUserId: thread.userId,
			kind: proposal.kind,
			payload: newPayload,
			diff: newDiff,
			targetItemId,
			status: "pending",
			expiresAt: getProposalExpiry(now),
			createdAt: now,
		});
		return {
			proposalId: newProposalId,
			summary: proposalSummary(proposal.kind, summaryCount),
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

const itemTools: ToolSet = {
	listItems: createTool({
		description:
			"List household items with server-side filters. Use this before answering questions about due dates, upcoming work, current tasks, item search, dismissed/restorable items, or who owns what. For 'What's overdue?' set due='overdue'; for due soon / next few days prompts, set due='next_few_days'. For 'What's unassigned?' set assignee='unassigned'; for 'What's on my plate?'/'What's assigned to me?' set assignee='me'. For bulk writes, call this with the narrowest matching filters and only pass explicit returned item ids to a bulk proposal; if hasMore/truncated is true, ask the user to narrow the request.",
		inputSchema: z.object({
			status: zReadableStatus.optional(),
			due: z
				.enum(["overdue", "next_few_days"])
				.optional()
				.describe(
					"Server-side relative due filter. Use 'overdue' for 'What's overdue?' and 'next_few_days' for due soon prompts.",
				),
			window: z
				.enum(["today", "this_week"])
				.optional()
				.describe(
					"Server-side calendar window for today or this week in the household timezone.",
				),
			assignee: z
				.enum(["unassigned", "me"])
				.optional()
				.describe(
					"Server-side owner filter over open (new/active) items. 'unassigned' returns items with no owner (use for 'What's unassigned?'); 'me' returns items owned by the current user. Counts/lists match the suggestion chips exactly.",
				),
			ownerUserId: z
				.string()
				.optional()
				.describe(
					"Filter by a specific household member user id. Resolve names with listHouseholdMembers first.",
				),
			type: zItemType.optional(),
			actionability: zActionability.optional(),
			query: z
				.string()
				.optional()
				.describe(
					"Search item title plus a bounded household slice of summary, location, and evidence text for this phrase.",
				),
			dateFrom: z
				.number()
				.optional()
				.describe("Epoch milliseconds lower bound for dateField."),
			dateTo: z
				.number()
				.optional()
				.describe("Epoch milliseconds upper bound for dateField."),
			dateField: z
				.enum(["primary", "due", "start"])
				.optional()
				.describe("Which item timestamp dateFrom/dateTo should filter."),
			sort: z
				.enum([
					"date_asc",
					"date_desc",
					"created_desc",
					"created_asc",
					"title_asc",
				])
				.optional(),
			includeDismissed: z
				.boolean()
				.optional()
				.describe(
					"Include dismissed items. status='dismissed' also returns dismissed items.",
				),
			limit: z.number().int().positive().max(100).optional(),
		}),
		execute: async (ctx, input): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runQuery(internal.assistant.listItemsForTool, {
				componentThreadId: ctx.threadId,
				status: input.status,
				due: input.due,
				window: input.window,
				assignee: input.assignee,
				ownerUserId: input.ownerUserId as Id<"users"> | undefined,
				type: input.type,
				actionability: input.actionability,
				query: input.query,
				dateFrom: input.dateFrom,
				dateTo: input.dateTo,
				dateField: input.dateField,
				sort: input.sort,
				includeDismissed: input.includeDismissed,
				limit: input.limit,
			});
		},
	}),
	listAssignmentSummary: createTool({
		description:
			"Summarize open actionable item assignments by active household member. Use this for questions like 'who has nothing assigned?', 'who has the most work?', or assignment coverage. It returns each active member's open action item count plus the unassigned count.",
		inputSchema: z.object({}),
		execute: async (ctx): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runQuery(
				internal.assistant.listAssignmentSummaryForTool,
				{ componentThreadId: ctx.threadId },
			);
		},
	}),
	listReviewQueue: createTool({
		description:
			"List the inbox Review queue: AI-extracted candidates awaiting the user's approval (NOT confirmed items). Use this whenever the user mentions the 'review queue', 'items to review', 'suggestions to review', or asks what is waiting in their inbox to approve. These are distinct from items returned by listItems.",
		inputSchema: z.object({
			limit: z.number().int().positive().max(100).optional(),
		}),
		execute: async (ctx, input): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runQuery(internal.assistant.listReviewQueueForTool, {
				componentThreadId: ctx.threadId,
				limit: input.limit,
			});
		},
	}),
	getItem: createTool({
		description: "Get one household item by id.",
		inputSchema: z.object({
			itemId: z.string(),
		}),
		execute: async (ctx, input): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runQuery(internal.assistant.getItemForTool, {
				componentThreadId: ctx.threadId,
				itemId: input.itemId as Id<"items">,
			});
		},
	}),
	listItemEvents: createTool({
		description:
			"List recent history/events for one item, newest first. Use this when the user asks what changed, who assigned/completed/dismissed/restored an item, or why an item looks different.",
		inputSchema: z.object({
			itemId: z.string(),
			limit: z.number().int().positive().max(50).optional(),
		}),
		execute: async (ctx, input): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runQuery(internal.assistant.listItemEventsForTool, {
				componentThreadId: ctx.threadId,
				itemId: input.itemId as Id<"items">,
				limit: input.limit,
			});
		},
	}),
	resolveItemTiming: createTool({
		description:
			"Resolve natural-language timing text into item timestamps in the household timezone. Use this before listItems for relative date ranges other than built-in overdue/due-soon/today/this-week filters, and before update/bulkUpdate when the user asks to reschedule by words like 'next Friday' or 'tomorrow morning'.",
		inputSchema: z.object({
			text: z.string(),
			itemType: zItemType.optional(),
			mode: z.enum(["due", "start"]).optional(),
		}),
		execute: async (ctx, input): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runQuery(internal.assistant.resolveItemTimingForTool, {
				componentThreadId: ctx.threadId,
				text: input.text,
				itemType: input.itemType,
				mode: input.mode,
			});
		},
	}),
	listHouseholdMembers: createTool({
		description:
			"List active household members so assignment requests can resolve names to user ids. Each member has `userId`, `userName`, and `isCurrentUser` (true for the person you are talking to — use this to resolve 'me'/'I'/'my').",
		inputSchema: z.object({}),
		execute: async (ctx): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runQuery(
				internal.assistant.listHouseholdMembersForTool,
				{
					componentThreadId: ctx.threadId,
				},
			);
		},
	}),
	createItemsFromText: createTool({
		description:
			"Parse a natural-language instruction into item drafts, then create a pending create-items proposal. This never writes items directly. To assign the created item(s) to a household member, first call listHouseholdMembers to resolve the name, then pass that member's userId as `ownerUserId` — it is applied to EVERY item created by this call. The text parser does NOT understand 'assign to …' phrasing, so the only way to assign at creation is this parameter. If different items should go to different owners (or some should stay unassigned), make separate createItemsFromText calls.",
		inputSchema: z.object({
			text: z.string(),
			ownerUserId: z.string().nullable().optional(),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			const thread = await ctx.runQuery(
				internal.assistant.getThreadByComponentThreadIdForTool,
				{ componentThreadId: ctx.threadId },
			);
			const parsed: {
				status: "ok" | "capped" | "error";
				drafts?: DraftItem[];
				meter?: Meter;
				code?: string;
			} = await ctx.runAction(internal.quickcreate.parseInternal, {
				householdId: thread.householdId,
				text: input.text,
				requestId: `assistant:${ctx.messageId ?? "unknown"}:${options.toolCallId}`,
			});
			if (parsed.status !== "ok") return parsed;
			// The parser never emits an owner; fold the (already name-resolved)
			// ownerUserId onto every draft so assignment-at-creation works.
			const ownerUserId = input.ownerUserId
				? (input.ownerUserId as Id<"users">)
				: null;
			const drafts = (parsed.drafts ?? []).map((draft) => ({
				...draft,
				ownerUserId,
			}));
			const proposal = await ctx.runMutation(
				internal.assistant.createCreateItemsProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					text: input.text,
					drafts,
				},
			);
			return {
				status: "proposal",
				proposalId: proposal.proposalId,
				summary: proposal.summary,
			};
		},
	}),
	updateItem: createTool({
		description:
			"Create a pending proposal to update editable item fields. This never mutates directly.",
		inputSchema: z.object({
			itemId: z.string(),
			fields: zEditableItemPatch,
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createUpdateItemProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					itemId: input.itemId as Id<"items">,
					fields: input.fields,
				},
			);
		},
	}),
	setItemStatus: createTool({
		description:
			"Create a pending proposal to set an item status to new, active, or done. This never mutates directly.",
		inputSchema: z.object({
			itemId: z.string(),
			status: z.enum(["new", "active", "done"]),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createSetStatusProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					itemId: input.itemId as Id<"items">,
					status: input.status,
				},
			);
		},
	}),
	assignItem: createTool({
		description:
			"Create a pending proposal to assign or clear an item owner. Use listHouseholdMembers first for user ids. This never mutates directly.",
		inputSchema: z.object({
			itemId: z.string(),
			ownerUserId: z.string().nullable(),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createAssignProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					itemId: input.itemId as Id<"items">,
					ownerUserId: input.ownerUserId as Id<"users"> | null,
				},
			);
		},
	}),
	dismissItem: createTool({
		description:
			"Create a pending proposal to dismiss an item. Treat user phrases like delete/remove as dismiss. This never mutates directly.",
		inputSchema: z.object({
			itemId: z.string(),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createDismissProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					itemId: input.itemId as Id<"items">,
				},
			);
		},
	}),
	bulkAssignItems: createTool({
		description:
			"Create one pending proposal to assign or unassign multiple confirmed items. First call listItems with narrow filters, make sure hasMore/truncated is false, and pass only explicit returned item ids. Use listHouseholdMembers first for owner user ids.",
		inputSchema: z.object({
			itemIds: z.array(z.string()).min(1).max(ASSISTANT_BULK_ITEM_LIMIT),
			ownerUserId: z.string().nullable(),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createBulkItemActionProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					operation: "assign",
					ownerUserId: input.ownerUserId as Id<"users"> | null,
				},
			);
		},
	}),
	bulkSetItemStatus: createTool({
		description:
			"Create one pending proposal to set multiple confirmed items to new, active, or done. First call listItems with narrow filters, make sure hasMore/truncated is false, and pass only explicit returned item ids.",
		inputSchema: z.object({
			itemIds: z.array(z.string()).min(1).max(ASSISTANT_BULK_ITEM_LIMIT),
			status: z.enum(["new", "active", "done"]),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createBulkItemActionProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					operation: "setStatus",
					status: input.status,
				},
			);
		},
	}),
	bulkDismissItems: createTool({
		description:
			"Create one pending proposal to dismiss multiple confirmed items. Treat delete/remove as dismiss/remove from active views, not permanent deletion. First call listItems with narrow filters, make sure hasMore/truncated is false, and pass only explicit returned item ids.",
		inputSchema: z.object({
			itemIds: z.array(z.string()).min(1).max(ASSISTANT_BULK_ITEM_LIMIT),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createBulkItemActionProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					operation: "dismiss",
				},
			);
		},
	}),
	bulkUpdateItems: createTool({
		description:
			"Create one pending proposal to apply the same editable field patch to multiple confirmed items. Use resolveItemTiming first for natural-language timing, listHouseholdMembers first for owner changes, and listItems first with narrow filters; do not use this if listItems returned hasMore/truncated.",
		inputSchema: z.object({
			itemIds: z.array(z.string()).min(1).max(ASSISTANT_BULK_ITEM_LIMIT),
			fields: zEditableItemPatch,
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createBulkItemActionProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					operation: "updateFields",
					fields: input.fields,
				},
			);
		},
	}),
	restoreItems: createTool({
		description:
			"Create one pending proposal to restore dismissed items back to new or active. First call listItems with status='dismissed' or includeDismissed=true to find the item ids. This never mutates directly.",
		inputSchema: z.object({
			itemIds: z.array(z.string()).min(1).max(ASSISTANT_BULK_ITEM_LIMIT),
			status: z.enum(["new", "active"]).optional(),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createRestoreItemsProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					status: input.status,
				},
			);
		},
	}),
	listPendingProposals: createTool({
		description:
			"List the user's still-PENDING (unconfirmed) proposals in this thread — the cards awaiting Confirm/Edit/Reject. Use this to resolve what the user means by 'it'/'that' when they ask to change something they just proposed but have NOT confirmed (e.g. 'now assign that to me'). A just-created item lives only as a pending create proposal until confirmed, so it will NOT appear in listItems — find it here. Returns each proposal's `proposalId`, `kind`, and current owner/fields. Pair with revisePendingProposal to change one.",
		inputSchema: z.object({}),
		execute: async (ctx): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runQuery(
				internal.assistant.listPendingProposalsForTool,
				{ componentThreadId: ctx.threadId },
			);
		},
	}),
	revisePendingProposal: createTool({
		description:
			"Revise a still-PENDING (unconfirmed) proposal before the user confirms it — e.g. 'assign that to me', 'change the due date on it', or 'only change the second draft'. Use this INSTEAD of assignItem/updateItem when the target is a proposal that hasn't been confirmed yet (its item does not exist in listItems and those tools would fail with 'Item not found'). Call listPendingProposals first to get proposalId and draftIndex values, and listHouseholdMembers to resolve names. Pass `ownerUserId` to (re)assign (null to clear) and/or `fields` to change editable fields; for a create proposal, omit draftIndexes to edit every draft or pass draftIndexes to edit only selected drafts. This supersedes the old proposal with a fresh pending one and never writes directly.",
		inputSchema: z.object({
			proposalId: z.string(),
			ownerUserId: z.string().nullable().optional(),
			fields: zEditableItemPatch.optional(),
			draftIndexes: z.array(z.number().int().nonnegative()).optional(),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.revisePendingProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: getComponentMessageId(ctx.messageId),
					toolCallId: options.toolCallId,
					proposalId: input.proposalId as Id<"assistantProposals">,
					ownerUserId:
						input.ownerUserId === undefined
							? undefined
							: (input.ownerUserId as Id<"users"> | null),
					fields: input.fields,
					draftIndexes: input.draftIndexes,
				},
			);
		},
	}),
	confirmPendingProposal: createTool({
		description:
			"Confirm/apply a visible pending proposal in the current thread when the user explicitly says yes/confirm/apply in chat. Call listPendingProposals first, then call this once per proposal to confirm. Do not use for ambiguous consent.",
		inputSchema: z.object({
			proposalId: z.string(),
		}),
		execute: async (ctx, input): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.confirmPendingProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					proposalId: input.proposalId as Id<"assistantProposals">,
				},
			);
		},
	}),
	rejectPendingProposal: createTool({
		description:
			"Reject/cancel a visible pending proposal in the current thread when the user explicitly says no/reject/cancel in chat. Call listPendingProposals first, then call this once per proposal to reject. Do not use for ambiguous feedback.",
		inputSchema: z.object({
			proposalId: z.string(),
		}),
		execute: async (ctx, input): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.rejectPendingProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					proposalId: input.proposalId as Id<"assistantProposals">,
				},
			);
		},
	}),
};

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
