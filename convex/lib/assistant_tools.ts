import { createTool, type ToolCtx } from "@convex-dev/agent";
import type { ModelMessage, ToolSet } from "ai";
import { z } from "zod/v4";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { resolveAssistantMemberName } from "./assistant_member_resolution";
import {
	ASSISTANT_BULK_ITEM_LIMIT,
	type DraftItem,
	type EditableItemPatch,
	type Meter,
	requireAssistantToolMessageId,
	zActionability,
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
const EXPLICIT_DAY_REFERENCE_PATTERN =
	/\b(?:today|tomorrow|tonight|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|\d{4}-\d{2}-\d{2}|\d{1,2}[/.-]\d{1,2})\b/i;
const EXPLICIT_TIME_PATTERN = /\b\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)\b/i;

type AssistantToolEditableFields = Omit<EditableItemPatch, "ownerUserId"> & {
	ownerUserId?: string | null;
};

const zAssistantOwnerSelection = z.discriminatedUnion("mode", [
	z.object({ mode: z.literal("current_user") }),
	z.object({ mode: z.literal("unassigned") }),
	z.object({
		mode: z.literal("member"),
		name: z.string(),
	}),
]);

const zAssistantItemChange = z.discriminatedUnion("field", [
	z.object({
		field: z.literal("actionability"),
		value: zActionability,
	}),
	z.object({
		field: z.literal("type"),
		value: zItemType,
	}),
	z.object({
		field: z.literal("title"),
		value: z.string(),
	}),
	z.object({
		field: z.literal("summary"),
		value: z.string().nullable(),
	}),
	z.object({
		field: z.literal("location"),
		value: z.string().nullable(),
	}),
	z.object({
		field: z.literal("owner"),
		value: zAssistantOwnerSelection,
	}),
	z.object({
		field: z.literal("kid"),
		value: z
			.string()
			.nullable()
			.describe(
				"The registered kid's name from the user's request, or null to remove the kid tag.",
			),
	}),
	z.object({
		field: z.literal("timingText"),
		value: z.string(),
	}),
]);

type ListItemsArgs = {
	status?: z.infer<typeof zReadableStatus>;
	due?: "overdue" | "next_few_days";
	window?: "today" | "this_week";
	assignee?: "unassigned" | "me";
	ownerUserId?: Id<"users">;
	kidId?: Id<"kids">;
	type?: z.infer<typeof zItemType>;
	actionability?: z.infer<typeof zActionability>;
	query?: string;
	dateFrom?: number;
	dateTo?: number;
	dateField?: "primary" | "due" | "start";
	sort?:
		| "date_asc"
		| "date_desc"
		| "created_desc"
		| "created_asc"
		| "title_asc";
	includeDismissed?: boolean;
	limit?: number;
};

const zListItemsOwnership = z.enum(["household", "mine", "unassigned"]);

function editableArgsFromChanges(
	changes: z.infer<typeof zAssistantItemChange>[],
) {
	const fields: AssistantToolEditableFields = {};
	let owner: z.infer<typeof zAssistantOwnerSelection> | undefined;
	let kid: string | null | undefined;
	let timingText: string | undefined;
	for (const change of changes) {
		switch (change.field) {
			case "actionability":
				fields.actionability = change.value;
				break;
			case "type":
				fields.type = change.value;
				break;
			case "title":
				fields.title = change.value;
				break;
			case "summary":
				fields.summary = change.value;
				break;
			case "location":
				fields.location = change.value;
				break;
			case "owner":
				owner = change.value;
				break;
			case "kid":
				kid = normalizeAssistantToolOwnerName(change.value);
				break;
			case "timingText": {
				const normalized = change.value.trim();
				if (normalized) timingText = normalized;
				break;
			}
		}
	}
	return {
		fields:
			Object.keys(fields).length > 0
				? normalizeAssistantToolEditableFields(fields)
				: undefined,
		owner,
		kid,
		timingText,
	};
}

function latestUserText(messages: ModelMessage[]) {
	return userTexts(messages).at(-1) ?? null;
}

function userTexts(messages: ModelMessage[]) {
	return messages.flatMap((message) => {
		if (message.role !== "user") return [];
		if (typeof message.content === "string") return [message.content];
		if (!Array.isArray(message.content)) return [];
		return [
			message.content
				.filter(
					(
						part,
					): part is Extract<
						(typeof message.content)[number],
						{ type: "text" }
					> => part.type === "text",
				)
				.map((part) => part.text)
				.join(" "),
		];
	});
}

function exactTimeOnlyPhrase(messages: ModelMessage[]) {
	const text = latestUserText(messages);
	if (!text || EXPLICIT_DAY_REFERENCE_PATTERN.test(text)) return null;
	return text.match(EXPLICIT_TIME_PATTERN)?.[0] ?? null;
}

async function resolveAssistantToolOwner(
	ctx: ToolCtx,
	componentThreadId: string,
	selection: z.infer<typeof zAssistantOwnerSelection>,
): Promise<
	| { status: "ok"; ownerUserId: Id<"users"> | null; ownerName: string | null }
	| { status: "needs_clarification"; message: string }
> {
	if (selection.mode === "unassigned") {
		return { status: "ok", ownerUserId: null, ownerName: null };
	}
	const members = await ctx.runQuery(
		internal.assistant.listHouseholdMembersForTool,
		{ componentThreadId },
	);
	if (selection.mode === "current_user") {
		const currentUser = members.find((member) => member.isCurrentUser);
		if (!currentUser) {
			return {
				status: "needs_clarification",
				message: "I couldn't resolve the current household member.",
			};
		}
		return {
			status: "ok",
			ownerUserId: currentUser.userId,
			ownerName: currentUser.userName ?? currentUser.userEmail ?? "you",
		};
	}
	const currentUser = members.find((member) => member.isCurrentUser);
	if (!currentUser) {
		return {
			status: "needs_clarification",
			message: "I couldn't resolve the current household member.",
		};
	}
	const resolved = resolveAssistantMemberName(
		members,
		currentUser.userId,
		selection.name,
	);
	if (resolved.kind !== "one") {
		return {
			status: "needs_clarification",
			message:
				resolved.kind === "none"
					? `I couldn't find an active household member named "${selection.name.trim()}".`
					: `I found multiple household members matching "${selection.name.trim()}". Which one do you mean?`,
		};
	}
	return {
		status: "ok",
		ownerUserId: resolved.userId,
		ownerName: resolved.displayName,
	};
}

// Fold a requested kid change (name, or null to clear) into an editable-fields
// patch. Kid names resolve server-side against the registered roster; the
// model never supplies kid ids.
async function resolveAssistantToolKidPatch(
	ctx: ToolCtx,
	componentThreadId: string,
	kid: string | null | undefined,
	fields: EditableItemPatch | undefined,
): Promise<
	| { status: "ok"; fields: EditableItemPatch | undefined }
	| { status: "needs_clarification"; message: string }
> {
	if (kid === undefined) return { status: "ok", fields };
	if (kid === null) {
		return { status: "ok", fields: { ...(fields ?? {}), kidId: null } };
	}
	const resolved = await ctx.runQuery(internal.assistant.resolveKidForTool, {
		componentThreadId,
		kidName: kid,
	});
	if (resolved.status !== "ok") {
		return { status: "needs_clarification", message: resolved.message };
	}
	return { status: "ok", fields: { ...(fields ?? {}), kidId: resolved.kidId } };
}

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
			"List confirmed household items with server-side filters. Every call must set ownership: household for all visible items, mine for the current user's items, or unassigned. Set only other fields required by the request. Use due for overdue/due-soon, window for today/this-week, query for item text, dateRange for other natural-language date ranges, and kidName to scope to items tagged for one registered kid (e.g. \"what's on for Maya\"). Never calculate epochs. For a referential follow-up, preserve the prior list scope in this call. Returned items include timingText, owner labels, and kidName tags. For bulk writes, pass only explicit returned item ids and stop unless canBulkAct is true.",
		inputSchema: z.object({
			ownership: zListItemsOwnership,
			kidName: z
				.string()
				.optional()
				.describe(
					"Registered kid's name to filter by kid tag. Only for kids, never household members.",
				),
			status: zReadableStatus.optional(),
			due: z.enum(["overdue", "next_few_days"]).optional(),
			window: z.enum(["today", "this_week"]).optional(),
			type: zItemType.optional(),
			actionability: zActionability.optional(),
			query: z.string().optional(),
			dateRange: z
				.object({
					text: z.string(),
					dateField: z.enum(["primary", "due", "start"]).optional(),
				})
				.optional()
				.describe(
					"Natural-language date range. Omit dateField for general item timing; use due/start only when the user explicitly names that field.",
				),
			sort: z
				.enum([
					"date_asc",
					"date_desc",
					"created_desc",
					"created_asc",
					"title_asc",
				])
				.optional(),
			includeDismissed: z.boolean().optional(),
			limit: z.number().int().positive().max(100).optional(),
		}),
		execute: async (ctx, input): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			const args: ListItemsArgs = {
				status: input.status,
				due: input.due,
				window: input.window,
				assignee:
					input.ownership === "mine"
						? "me"
						: input.ownership === "unassigned"
							? "unassigned"
							: undefined,
				type: input.type,
				actionability: input.actionability,
				query: input.query?.trim() || undefined,
				sort: input.sort,
				includeDismissed: input.includeDismissed,
				limit: input.limit,
			};
			if (input.kidName?.trim()) {
				const resolvedKid = await ctx.runQuery(
					internal.assistant.resolveKidForTool,
					{ componentThreadId: ctx.threadId, kidName: input.kidName },
				);
				if (resolvedKid.status !== "ok") {
					return {
						status: "needs_clarification",
						message: resolvedKid.message,
					};
				}
				args.kidId = resolvedKid.kidId;
			}
			if (input.dateRange) {
				const dateField = input.dateRange.dateField ?? "primary";
				const resolved = await ctx.runQuery(
					internal.assistant.resolveItemTimingForTool,
					{
						componentThreadId: ctx.threadId,
						text: input.dateRange.text,
						mode: dateField === "start" ? "start" : "due",
					},
				);
				if (
					typeof resolved.rangeStartAt !== "number" ||
					typeof resolved.rangeEndAt !== "number"
				) {
					return {
						status: "needs_clarification",
						message: `I couldn't resolve "${input.dateRange.text}" to a date range. Ask the user to clarify.`,
					};
				}
				args.dateFrom = resolved.rangeStartAt;
				args.dateTo = resolved.rangeEndAt;
				args.dateField = dateField;
			}
			return await ctx.runQuery(internal.assistant.listItemsForTool, {
				componentThreadId: ctx.threadId,
				...args,
			});
		},
	}),
	listKids: createTool({
		description:
			"List the household's registered kids (names and nicknames/aliases). Kids are NOT household members: they can be tagged on items (kid tags) but can never own or be assigned items. Use this to check whether a name in a request refers to a registered kid, or to answer questions about which kids are set up.",
		inputSchema: z.object({}),
		execute: async (ctx): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			return await ctx.runQuery(internal.assistant.listKidsForTool, {
				componentThreadId: ctx.threadId,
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
	createItemsFromText: createTool({
		description:
			"Parse a natural-language instruction into item drafts, then create a pending create-items proposal. This never writes items directly. Omit assignment to default to the current user. Set assignment only when the user explicitly requests unassigned or names another household member. If different items should go to different owners, make separate calls.",
		inputSchema: z.object({
			text: z.string(),
			assignment: zAssistantOwnerSelection.optional(),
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
			const owner = await resolveAssistantToolOwner(
				ctx,
				ctx.threadId,
				input.assignment ?? { mode: "current_user" },
			);
			if (owner.status !== "ok") return owner;
			const explicitOwnerUserId = owner.ownerUserId;
			const drafts = (parsed.drafts ?? []).map((draft) => ({
				...draft,
				ownerUserId: explicitOwnerUserId,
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
			"Create a pending proposal to update editable non-timing, non-owner item fields, including the item's kid tag. Pass ONLY requested edits in `changes`. Use a kid change with the registered kid's name to tag which kid an item is about (value=null removes the tag); kids are never owners. Timing fields are intentionally unavailable: use rescheduleItem. Owner changes must use assignItem or assignItemByName. This never mutates directly.",
		inputSchema: z.object({
			itemId: z.string(),
			changes: z
				.array(
					z.discriminatedUnion("field", [
						z.object({
							field: z.literal("actionability"),
							value: zActionability,
						}),
						z.object({ field: z.literal("type"), value: zItemType }),
						z.object({ field: z.literal("title"), value: z.string() }),
						z.object({
							field: z.literal("summary"),
							value: z.string().nullable(),
						}),
						z.object({
							field: z.literal("location"),
							value: z.string().nullable(),
						}),
						z.object({
							field: z.literal("kid"),
							value: z
								.string()
								.nullable()
								.describe(
									"The registered kid's name from the user's request, or null to remove the kid tag.",
								),
						}),
					]),
				)
				.min(1),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			const changes = editableArgsFromChanges(input.changes);
			const kidPatch = await resolveAssistantToolKidPatch(
				ctx,
				ctx.threadId,
				changes.kid,
				changes.fields,
			);
			if (kidPatch.status !== "ok") return kidPatch;
			return await ctx.runMutation(
				internal.assistant.createUpdateItemProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemId: input.itemId as Id<"items">,
					fields: kidPatch.fields ?? {},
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
			"Create a pending proposal to assign or clear an item owner. Use owner.mode='current_user' for me/myself, 'unassigned' to clear, or 'member' with a household member name. This never mutates directly.",
		inputSchema: z.object({
			itemId: z.string(),
			owner: zAssistantOwnerSelection,
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			const owner = await resolveAssistantToolOwner(
				ctx,
				ctx.threadId,
				input.owner,
			);
			if (owner.status !== "ok") return owner;
			return await ctx.runMutation(
				internal.assistant.createAssignProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemId: input.itemId as Id<"items">,
					ownerUserId: owner.ownerUserId,
				},
			);
		},
	}),
	assignItemByName: createTool({
		description:
			"Create a pending proposal to assign or unassign one existing confirmed item by its title/search text and a household member name. Prefer this for natural-language requests like 'assign tennis lesson to Jordan' because it resolves the item and assignee in one backend step. Pass ownerName=null to unassign. Owners must be household members (adults) — for a registered kid's name, use updateItem with a kid change instead. This never mutates directly; it returns a clarification message if the item or member is missing or ambiguous.",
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
			"Create one pending proposal to assign or unassign multiple confirmed items. First call listItems with narrow filters, make sure canBulkAct is true, and pass only explicit returned item ids. Use owner.mode='current_user' for me/myself, 'unassigned' to clear, or 'member' with a household member name.",
		inputSchema: z.object({
			itemIds: z.array(z.string()).min(1).max(ASSISTANT_BULK_ITEM_LIMIT),
			owner: zAssistantOwnerSelection,
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			const owner = await resolveAssistantToolOwner(
				ctx,
				ctx.threadId,
				input.owner,
			);
			if (owner.status !== "ok") return owner;
			return await ctx.runMutation(
				internal.assistant.createBulkItemActionProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					operation: "assign",
					ownerUserId: owner.ownerUserId,
				},
			);
		},
	}),
	bulkSetItemStatus: createTool({
		description:
			"Create one pending proposal to set multiple confirmed items to new, active, or done. First call listItems with narrow filters, make sure canBulkAct is true, and pass only explicit returned item ids.",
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
			"Create one pending proposal to dismiss multiple confirmed items. Treat delete/remove as dismiss/remove from active views, not permanent deletion. First call listItems with narrow filters, make sure canBulkAct is true, and pass only explicit returned item ids.",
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
			"Create one pending proposal to apply the same edit to multiple confirmed items, including kid-tag changes via a kid change (registered kid's name, or null to remove tags). Pass ONLY requested edits as entries in `changes`. For a shared due/start change, use a timingText change containing the user's exact natural-language phrase; the server resolves it in the household timezone. Never calculate epoch timestamps. Use bulkAssignItems for owner changes and listItems first with narrow filters; do not use this unless listItems returned canBulkAct=true.",
		inputSchema: z.object({
			itemIds: z.array(z.string()).min(1).max(ASSISTANT_BULK_ITEM_LIMIT),
			changes: z
				.array(
					z.discriminatedUnion("field", [
						z.object({
							field: z.literal("actionability"),
							value: zActionability,
						}),
						z.object({ field: z.literal("type"), value: zItemType }),
						z.object({ field: z.literal("title"), value: z.string() }),
						z.object({
							field: z.literal("summary"),
							value: z.string().nullable(),
						}),
						z.object({
							field: z.literal("location"),
							value: z.string().nullable(),
						}),
						z.object({
							field: z.literal("kid"),
							value: z
								.string()
								.nullable()
								.describe(
									"The registered kid's name from the user's request, or null to remove the kid tag.",
								),
						}),
						z.object({
							field: z.literal("timingText"),
							value: z.string(),
						}),
					]),
				)
				.min(1),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			const changes = editableArgsFromChanges(input.changes);
			const kidPatch = await resolveAssistantToolKidPatch(
				ctx,
				ctx.threadId,
				changes.kid,
				changes.fields,
			);
			if (kidPatch.status !== "ok") return kidPatch;
			return await ctx.runMutation(
				internal.assistant.createBulkItemActionProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					operation: "updateFields",
					fields: kidPatch.fields,
					timingText: changes.timingText,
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
			"Revise a still-PENDING (unconfirmed) proposal before the user confirms it. Use this INSTEAD of assignItem/updateItem when the target is a proposal that hasn't been confirmed yet. Call listPendingProposals first. Pass ONLY requested edits as entries in `changes`. For owner changes, use owner mode='current_user', 'unassigned', or 'member' with a name; never copy raw ids from the proposal. For timing, use a timingText change containing the user's exact phrase; never calculate epochs. Omit draftIndexes to edit every draft, or pass selected indexes. This never writes directly. When the result includes resolvedTimingText/responseInstruction, use that exact result in your response and ignore dates inferred in your tool arguments.",
		inputSchema: z.object({
			proposalId: z.string(),
			changes: z.array(zAssistantItemChange).min(1),
			draftIndexes: z.array(z.number().int().nonnegative()).optional(),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			const changes = editableArgsFromChanges(input.changes);
			if (changes.timingText) {
				changes.timingText =
					exactTimeOnlyPhrase(options?.messages ?? []) ?? changes.timingText;
			}
			const owner = changes.owner
				? await resolveAssistantToolOwner(ctx, ctx.threadId, changes.owner)
				: null;
			if (owner?.status === "needs_clarification") return owner;
			const kidPatch = await resolveAssistantToolKidPatch(
				ctx,
				ctx.threadId,
				changes.kid,
				changes.fields,
			);
			if (kidPatch.status !== "ok") return kidPatch;
			return await ctx.runMutation(
				internal.assistant.revisePendingProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					proposalId: input.proposalId as Id<"assistantProposals">,
					ownerUserId: owner?.ownerUserId,
					fields: kidPatch.fields,
					timingText: changes.timingText,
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
