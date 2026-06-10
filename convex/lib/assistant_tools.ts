import { createTool } from "@convex-dev/agent";
import type { ToolSet } from "ai";
import { z } from "zod/v4";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import {
	ASSISTANT_BULK_ITEM_LIMIT,
	type DraftItem,
	type EditableItemPatch,
	type Meter,
	requireAssistantToolMessageId,
	zActionability,
	zEditableItemPatch,
	zItemType,
	zReadableStatus,
} from "./assistant_shared";

const NULL_OWNER_INPUTS = new Set([
	"",
	"clear",
	"none",
	"null",
	"unassign",
	"unassigned",
]);

type AssistantToolEditableFields = Omit<EditableItemPatch, "ownerUserId"> & {
	ownerUserId?: string | null;
};

export function normalizeAssistantToolOwnerUserId(
	value: string | null | undefined,
): Id<"users"> | null | undefined {
	if (value === undefined || value === null) return value;
	const normalized = value.trim();
	if (NULL_OWNER_INPUTS.has(normalized.toLowerCase())) return null;
	return normalized as Id<"users">;
}

export function normalizeAssistantToolOwnerName(value: string | null) {
	if (value === null) return null;
	const normalized = value.trim();
	if (NULL_OWNER_INPUTS.has(normalized.toLowerCase())) return null;
	return normalized;
}

export function normalizeAssistantToolEditableFields(
	fields: AssistantToolEditableFields,
): EditableItemPatch {
	const { ownerUserId: rawOwnerUserId, ...rest } = fields;
	if (!Object.hasOwn(fields, "ownerUserId")) return rest;
	const ownerUserId = normalizeAssistantToolOwnerUserId(rawOwnerUserId);
	return { ...fields, ownerUserId: ownerUserId ?? null };
}

export const itemTools: ToolSet = {
	listItems: createTool({
		description:
			"List household items with server-side filters. Use this before answering questions about due dates, upcoming work, current tasks, item search, dismissed/restorable items, or who owns what. For prompts mentioning overdue, set due='overdue'; for due soon / coming up / next few days prompts, set due='next_few_days'; for this week / at a glance, set window='this_week'. Returned items include timingText in the household timezone; for a single matching item, include that timingText plus useful status/summary/location/owner details in the answer. For prompts mentioning unassigned, set assignee='unassigned'; for 'What's on my plate?'/'What's assigned to me?' set assignee='me'. For bulk writes, call this with the narrowest matching filters and only pass explicit returned item ids to a bulk proposal; if hasMore/truncated is true, ask the user to narrow the request.",
		inputSchema: z.object({
			status: zReadableStatus.optional(),
			due: z
				.enum(["overdue", "next_few_days"])
				.optional()
				.describe(
					"Server-side relative due filter. Use 'overdue' for prompts mentioning overdue and 'next_few_days' for due soon, coming up, or next few days prompts.",
				),
			window: z
				.enum(["today", "this_week"])
				.optional()
				.describe(
					"Server-side calendar window for today or this week in the household timezone, including at-a-glance prompts.",
				),
			assignee: z
				.enum(["unassigned", "me"])
				.optional()
				.describe(
					"Server-side owner filter over open (new/active) items. 'unassigned' returns items with no owner (use for prompts mentioning unassigned); 'me' returns items owned by the current user. Counts/lists match the suggestion chips exactly.",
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
			"Resolve natural-language timing text in the household timezone. Use this before listItems for relative date ranges other than built-in overdue/due-soon/today/this-week filters, and before bulkUpdate when one shared explicit timestamp is required. For a single confirmed item reschedule, use rescheduleItem instead so date-only moves preserve its existing time. The response always includes `now` (current epoch ms) and the household timezone. Point phrases return dueAt/startAt for scheduling. Range phrases ('next week', 'next month', 'this weekend', 'June', 'next 10 days') return rangeStartAt/rangeEndAt — pass those directly as listItems dateFrom/dateTo. requiresReviewOverride=true only means the phrase does not pin a single timestamp; a returned range is still valid for queries, but ask the user for a specific day before proposing a reschedule from it. If the response contains neither point timestamps nor a range, NEVER invent epoch milliseconds for dateFrom/dateTo — ask the user to clarify the dates instead.",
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
			"Parse a natural-language instruction into item drafts, then create a pending create-items proposal. This never writes items directly. When `ownerUserId` is omitted, every ownerless draft is assigned to the current user by default. Pass `ownerUserId=null` only when the user explicitly asks for the new item(s) to be unassigned. To assign the created item(s) to another household member, first call listHouseholdMembers to resolve the name, then pass that member's userId — it is applied to EVERY item created by this call. If different items should go to different owners, make separate createItemsFromText calls.",
		inputSchema: z.object({
			text: z.string(),
			ownerUserId: z.string().nullable().optional(),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			const componentMessageId = requireAssistantToolMessageId(ctx);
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
				requestId: `assistant:${componentMessageId}:${options.toolCallId}`,
			});
			if (parsed.status !== "ok") return parsed;
			const explicitOwnerUserId = normalizeAssistantToolOwnerUserId(
				input.ownerUserId,
			);
			const drafts = (parsed.drafts ?? []).map((draft) => ({
				...draft,
				ownerUserId:
					explicitOwnerUserId === undefined
						? (draft.ownerUserId ?? thread.userId)
						: explicitOwnerUserId,
			}));
			const assignment =
				drafts.length > 0 &&
				drafts.every((draft) => draft.ownerUserId === thread.userId)
					? "current_user"
					: drafts.length > 0 &&
							drafts.every((draft) => draft.ownerUserId === null)
						? "unassigned"
						: "other_or_mixed";
			const proposal = await ctx.runMutation(
				internal.assistant.createCreateItemsProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId,
					toolCallId: options.toolCallId,
					text: input.text,
					drafts,
				},
			);
			return {
				status: "proposal",
				proposalId: proposal.proposalId,
				summary: proposal.summary,
				assignment,
			};
		},
	}),
	updateItem: createTool({
		description:
			"Create a pending proposal to update editable non-timing item fields. Use rescheduleItem instead for due/start/end time changes so date-only moves preserve the existing local time. This never mutates directly.",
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
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemId: input.itemId as Id<"items">,
					fields: normalizeAssistantToolEditableFields(input.fields),
				},
			);
		},
	}),
	rescheduleItem: createTool({
		description:
			"Create a pending proposal to move one confirmed item using the user's natural-language timing phrase. Pass the phrase exactly (for example, 'Friday' or 'Friday at 8pm') instead of calculating timestamps. When the phrase changes only the date, the server preserves the item's existing local clock time and duration. An explicit time or all-day request overrides the existing time. This never mutates directly.",
		inputSchema: z.object({
			itemId: z.string(),
			timingText: z.string(),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createRescheduleItemProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemId: input.itemId as Id<"items">,
					timingText: input.timingText,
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
					componentMessageId: requireAssistantToolMessageId(ctx),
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
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemId: input.itemId as Id<"items">,
					ownerUserId:
						normalizeAssistantToolOwnerUserId(input.ownerUserId) ?? null,
				},
			);
		},
	}),
	assignItemByName: createTool({
		description:
			"Create a pending proposal to assign or unassign one existing confirmed item by its title/search text and a household member name. Prefer this for natural-language requests like 'assign tennis lesson to Jordan' because it resolves the item and assignee in one backend step. Pass ownerName=null to unassign. This never mutates directly; it returns a clarification message if the item or member is missing or ambiguous.",
		inputSchema: z.object({
			itemQuery: z
				.string()
				.describe(
					"The item title or short search phrase from the user's request.",
				),
			ownerName: z
				.string()
				.nullable()
				.describe(
					"The assignee name from the user's request, or null to unassign/clear the owner.",
				),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runMutation(
				internal.assistant.createAssignProposalByNameFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemQuery: input.itemQuery,
					ownerName: normalizeAssistantToolOwnerName(input.ownerName),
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
					componentMessageId: requireAssistantToolMessageId(ctx),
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
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					operation: "assign",
					ownerUserId:
						normalizeAssistantToolOwnerUserId(input.ownerUserId) ?? null,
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
					componentMessageId: requireAssistantToolMessageId(ctx),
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
					componentMessageId: requireAssistantToolMessageId(ctx),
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
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					operation: "updateFields",
					fields: normalizeAssistantToolEditableFields(input.fields),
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
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					status: input.status,
				},
			);
		},
	}),
	listPendingProposals: createTool({
		description:
			"List the user's still-PENDING (unconfirmed) proposals in this thread — the cards awaiting Confirm/Edit/Reject. Use this to resolve what the user means by 'it'/'that' when they ask to change something they just proposed but have NOT confirmed (e.g. 'now assign that to me'). A just-created item lives only as a pending create proposal until confirmed, so it will NOT appear in listItems — find it here. Returns each proposal's `proposalId`, `kind`, target title when applicable, and current owner/fields. Pair with revisePendingProposal to change one.",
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
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					proposalId: input.proposalId as Id<"assistantProposals">,
					ownerUserId: normalizeAssistantToolOwnerUserId(input.ownerUserId),
					fields: input.fields
						? normalizeAssistantToolEditableFields(input.fields)
						: undefined,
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
