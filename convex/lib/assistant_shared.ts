import type { ContextOptions } from "@convex-dev/agent";
import type { BillingWriteBlockReason } from "@solenne/constants";
import { v } from "convex/values";
import { z } from "zod/v4";
import type { Doc, Id } from "../_generated/dataModel";
import { env } from "../_generated/server";
import { DAY_MS, DEFAULT_DUE_SOON_DAYS } from "./item_read_model";
import {
	type RecurrenceArg,
	recurrenceArgValidator,
} from "./item_series_apply";

export const DEFAULT_ASSISTANT_MODEL = "openai/gpt-4.1-mini";
export const DEFAULT_ASSISTANT_MAX_STEPS = 8;
export const DEFAULT_ASSISTANT_MAX_OUTPUT_TOKENS = 1_200;
export const DEFAULT_ASSISTANT_RECENT_MESSAGES = 12;
export const DEFAULT_ASSISTANT_PROPOSAL_TTL_MS = 24 * 60 * 60 * 1_000;
export const DEFAULT_ASSISTANT_BASE_URL = "https://openrouter.ai/api/v1";
export const ASSISTANT_NAME = "SolenneAssistant";
export const ASSISTANT_DUE_SOON_DAYS = DEFAULT_DUE_SOON_DAYS;
export const ASSISTANT_DAY_MS = DAY_MS;
export const ASSISTANT_LIST_SOURCE_LIMIT = 200;
export const ASSISTANT_BULK_ITEM_LIMIT = 25;

const editableOptionalString = v.union(v.string(), v.null());
const editableOptionalNumber = v.union(v.number(), v.null());
const editableOptionalBoolean = v.union(v.boolean(), v.null());
const editableOptionalUserId = v.union(v.id("users"), v.null());
const editableOptionalKidId = v.union(v.id("kids"), v.null());

export const itemTypeValidator = v.union(
	v.literal("task"),
	v.literal("event"),
	v.literal("deadline"),
	v.literal("payment"),
	v.literal("form"),
	v.literal("pickup"),
	v.literal("bring"),
	v.literal("other"),
);
export const actionabilityValidator = v.union(
	v.literal("action"),
	v.literal("fyi"),
);
export const editableItemFields = {
	actionability: actionabilityValidator,
	type: itemTypeValidator,
	title: v.string(),
	summary: editableOptionalString,
	location: editableOptionalString,
	ownerUserId: v.optional(editableOptionalUserId),
	kidId: v.optional(editableOptionalKidId),
	dueAt: editableOptionalNumber,
	startAt: editableOptionalNumber,
	endAt: editableOptionalNumber,
	allDay: editableOptionalBoolean,
} as const;
export const editableItemPatchValidator = v.object({
	actionability: v.optional(actionabilityValidator),
	type: v.optional(itemTypeValidator),
	title: v.optional(v.string()),
	summary: v.optional(editableOptionalString),
	location: v.optional(editableOptionalString),
	ownerUserId: v.optional(editableOptionalUserId),
	kidId: v.optional(editableOptionalKidId),
	dueAt: v.optional(editableOptionalNumber),
	startAt: v.optional(editableOptionalNumber),
	endAt: v.optional(editableOptionalNumber),
	allDay: v.optional(editableOptionalBoolean),
});
export const draftItemValidator = v.object({
	...editableItemFields,
	// Optional so stored pending proposals created before recurrence validate.
	recurrence: v.optional(v.union(recurrenceArgValidator, v.null())),
	confidenceScore: v.union(v.number(), v.null()),
	requiresReview: v.boolean(),
	ambiguousTimingText: editableOptionalString,
	evidenceText: editableOptionalString,
});
export const proposalStatusValidator = v.union(
	v.literal("pending"),
	v.literal("applied"),
	v.literal("rejected"),
	v.literal("expired"),
	v.literal("superseded"),
);
export const settableStatusValidator = v.union(
	v.literal("new"),
	v.literal("active"),
	v.literal("done"),
);
export const readableStatusValidator = v.union(
	v.literal("new"),
	v.literal("active"),
	v.literal("done"),
	v.literal("dismissed"),
);
export const bulkItemOperationValidator = v.union(
	v.literal("assign"),
	v.literal("setStatus"),
	v.literal("dismiss"),
	v.literal("updateFields"),
);
export const listItemsSortValidator = v.union(
	v.literal("date_asc"),
	v.literal("date_desc"),
	v.literal("created_desc"),
	v.literal("created_asc"),
	v.literal("title_asc"),
);
export const listItemsDateFieldValidator = v.union(
	v.literal("primary"),
	v.literal("due"),
	v.literal("start"),
);
export const meterValidator = v.object({
	period: v.string(),
	cap: v.union(v.literal("unlimited"), v.number()),
	completedUnits: v.number(),
	reservedUnits: v.number(),
	remainingUnits: v.union(v.literal("unlimited"), v.number()),
});

export type EditableItemFields = {
	actionability: "action" | "fyi";
	type: Doc<"items">["type"];
	title: string;
	summary: string | null;
	location: string | null;
	ownerUserId?: Id<"users"> | null;
	kidId?: Id<"kids"> | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
};
export type DraftItem = EditableItemFields & {
	// Optional so stored proposals that predate recurring series stay valid.
	recurrence?: RecurrenceArg | null;
	confidenceScore: number | null;
	requiresReview: boolean;
	ambiguousTimingText: string | null;
	evidenceText: string | null;
};
export type EditableItemPatch = Partial<EditableItemFields>;
export type AssistantProposal = Doc<"assistantProposals">;
export type BulkItemOperation =
	| "assign"
	| "setStatus"
	| "dismiss"
	| "updateFields";
export type BulkItemPayload = {
	operation: BulkItemOperation;
	itemIds: Id<"items">[];
	ownerUserId?: Id<"users"> | null;
	status?: "new" | "active" | "done";
	fields?: EditableItemPatch;
	preview: Array<{ itemId: Id<"items">; title: string }>;
};
export type RestoreItemsPayload = {
	itemIds: Id<"items">[];
	status: "new" | "active";
	preview: Array<{ itemId: Id<"items">; title: string }>;
};
export type Meter = {
	period: string;
	cap: "unlimited" | number;
	completedUnits: number;
	reservedUnits: number;
	remainingUnits: "unlimited" | number;
};
export type SendMessageResult =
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
			reason: BillingWriteBlockReason | "usage_limit";
			pendingProposals: unknown[];
	  }
	| {
			status: "error";
			code: "provider_failed" | "empty_input";
	  };

export const zItemType = z.enum([
	"task",
	"event",
	"deadline",
	"payment",
	"form",
	"pickup",
	"bring",
	"other",
]);
export const zActionability = z.enum(["action", "fyi"]);
export const zEditableItemPatch = z.object({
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
export const zReadableStatus = z.enum(["new", "active", "done", "dismissed"]);

export function getPositiveIntEnv(
	raw: string | undefined,
	fallback: number,
): number {
	if (!raw) return fallback;
	const parsed = Number(raw);
	return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function getAssistantModelName() {
	return env.ASSISTANT_MODEL ?? env.OPENROUTER_MODEL ?? DEFAULT_ASSISTANT_MODEL;
}

export function getAssistantMaxSteps() {
	return getPositiveIntEnv(
		env.ASSISTANT_MAX_STEPS,
		DEFAULT_ASSISTANT_MAX_STEPS,
	);
}

export function getAssistantMaxOutputTokens() {
	return getPositiveIntEnv(
		env.ASSISTANT_MAX_OUTPUT_TOKENS,
		DEFAULT_ASSISTANT_MAX_OUTPUT_TOKENS,
	);
}

export function getAssistantProposalTtlMs() {
	return getPositiveIntEnv(
		env.ASSISTANT_PROPOSAL_TTL_MS,
		DEFAULT_ASSISTANT_PROPOSAL_TTL_MS,
	);
}

export function getAssistantContextOptions(): ContextOptions {
	return {
		recentMessages: getPositiveIntEnv(
			env.ASSISTANT_RECENT_MESSAGES,
			DEFAULT_ASSISTANT_RECENT_MESSAGES,
		),
		// Tool results describe state at the time of the earlier turn. Keeping them
		// out of later prompts prevents stale counts and item details from being
		// treated as current household state.
		excludeToolMessages: true,
	};
}

export function getProposalExpiry(now: number) {
	return now + getAssistantProposalTtlMs();
}

type AssistantToolMessageContext = {
	messageId?: string;
	promptMessageId?: string;
};

export function getAssistantToolMessageId(ctx: AssistantToolMessageContext) {
	return ctx.messageId ?? ctx.promptMessageId;
}

export function requireAssistantToolMessageId(
	ctx: AssistantToolMessageContext,
) {
	const messageId = getAssistantToolMessageId(ctx);
	if (!messageId) throw new Error("Missing assistant tool message context");
	return messageId;
}

export function getComponentMessageId(
	value: string | AssistantToolMessageContext | undefined,
) {
	if (typeof value === "string" || value === undefined) {
		return value ?? "unknown";
	}
	return getAssistantToolMessageId(value) ?? "unknown";
}
