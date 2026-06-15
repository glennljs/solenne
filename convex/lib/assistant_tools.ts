import { createTool, type ToolCtx } from "@convex-dev/agent";
import type { ModelMessage, ToolSet } from "ai";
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
		field: z.literal("timingText"),
		value: z.string(),
	}),
]);

const zListItemsFilter = z.discriminatedUnion("field", [
	z.object({
		field: z.literal("status"),
		value: zReadableStatus,
	}),
	z.object({
		field: z.literal("due"),
		value: z.enum(["overdue", "next_few_days"]),
	}),
	z.object({
		field: z.literal("window"),
		value: z.enum(["today", "this_week"]),
	}),
	z.object({
		field: z.literal("assignee"),
		value: z.enum(["unassigned", "me"]),
	}),
	z.object({
		field: z.literal("ownerUserId"),
		value: z.string(),
	}),
	z.object({
		field: z.literal("type"),
		value: zItemType,
	}),
	z.object({
		field: z.literal("actionability"),
		value: zActionability,
	}),
	z.object({
		field: z.literal("query"),
		value: z.string(),
	}),
	z.object({
		field: z.literal("dateRange"),
		text: z.string(),
		dateField: z.enum(["primary", "due", "start"]),
	}),
	z.object({
		field: z.literal("sort"),
		value: z.enum([
			"date_asc",
			"date_desc",
			"created_desc",
			"created_asc",
			"title_asc",
		]),
	}),
	z.object({
		field: z.literal("includeDismissed"),
		value: z.boolean(),
	}),
	z.object({
		field: z.literal("limit"),
		value: z.number().int().positive().max(100),
	}),
]);

type ListItemsArgs = {
	status?: z.infer<typeof zReadableStatus>;
	due?: "overdue" | "next_few_days";
	window?: "today" | "this_week";
	assignee?: "unassigned" | "me";
	ownerUserId?: Id<"users">;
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

function listItemsArgsFromFilters(
	filters: z.infer<typeof zListItemsFilter>[],
): {
	args: ListItemsArgs;
	dateRange?: { text: string; dateField: "primary" | "due" | "start" };
} {
	const args: ListItemsArgs = {};
	let dateRange:
		| { text: string; dateField: "primary" | "due" | "start" }
		| undefined;
	for (const filter of filters) {
		switch (filter.field) {
			case "status":
				args.status = filter.value;
				break;
			case "due":
				args.due = filter.value;
				break;
			case "window":
				args.window = filter.value;
				break;
			case "assignee":
				args.assignee = filter.value;
				break;
			case "ownerUserId": {
				const ownerUserId = normalizeAssistantToolOwnerUserId(filter.value);
				if (ownerUserId) args.ownerUserId = ownerUserId;
				break;
			}
			case "type":
				args.type = filter.value;
				break;
			case "actionability":
				args.actionability = filter.value;
				break;
			case "query": {
				const query = filter.value.trim();
				if (query) args.query = query;
				break;
			}
			case "dateRange":
				dateRange = {
					text: filter.text.trim(),
					dateField: filter.dateField,
				};
				break;
			case "sort":
				args.sort = filter.value;
				break;
			case "includeDismissed":
				args.includeDismissed = filter.value;
				break;
			case "limit":
				args.limit = filter.value;
				break;
		}
	}
	return { args, dateRange };
}

function editableArgsFromChanges(
	changes: z.infer<typeof zAssistantItemChange>[],
) {
	const fields: AssistantToolEditableFields = {};
	let owner: z.infer<typeof zAssistantOwnerSelection> | undefined;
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

function dateFieldForLatestUser(
	messages: ModelMessage[],
	fallback: "primary" | "due" | "start",
) {
	const text = latestUserText(messages)?.toLowerCase();
	if (!text) return fallback;
	if (/\b(due|deadline|overdue)\b/.test(text)) return "due";
	if (/\b(start|starts|starting|begin|begins|beginning)\b/.test(text)) {
		return "start";
	}
	return "primary";
}

function inheritedListScope(messages: ModelMessage[]):
	| { due: "overdue" | "next_few_days" }
	| { window: "today" | "this_week" }
	| {
			dateRange: {
				text: string;
				dateField: "primary";
			};
	  }
	| null {
	const texts = userTexts(messages);
	const latest = texts.at(-1)?.toLowerCase() ?? "";
	if (
		!/\b(which|those|them|ones|bits)\b/.test(latest) ||
		!/\b(mine|my|me)\b/.test(latest)
	) {
		return null;
	}
	const previous = texts.at(-2)?.toLowerCase();
	if (!previous) return null;
	const before = previous.match(/\bbefore\s+([a-z]+)\b/);
	if (before) {
		return {
			dateRange: {
				text: `before ${before[1]}`,
				dateField: "primary",
			},
		};
	}
	if (/\bthis week\b/.test(previous)) return { window: "this_week" };
	if (/\btoday\b/.test(previous)) return { window: "today" };
	if (/\boverdue\b/.test(previous)) return { due: "overdue" };
	if (/\b(due soon|coming up|next few days)\b/.test(previous)) {
		return { due: "next_few_days" };
	}
	return null;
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
	const requestedName = selection.name.trim().toLowerCase();
	const exactMatches = members.filter((member) =>
		[member.userName, member.userEmail]
			.filter((value): value is string => typeof value === "string")
			.some((value) => value.trim().toLowerCase() === requestedName),
	);
	const partialMatches =
		exactMatches.length > 0
			? exactMatches
			: members.filter((member) =>
					[member.userName, member.userEmail]
						.filter((value): value is string => typeof value === "string")
						.some((value) =>
							value.trim().toLowerCase().includes(requestedName),
						),
				);
	if (partialMatches.length !== 1) {
		return {
			status: "needs_clarification",
			message:
				partialMatches.length === 0
					? `I couldn't find an active household member named "${selection.name.trim()}".`
					: `I found multiple household members matching "${selection.name.trim()}". Which one do you mean?`,
		};
	}
	const owner = partialMatches[0];
	return {
		status: "ok",
		ownerUserId: owner.userId,
		ownerName: owner.userName ?? owner.userEmail ?? selection.name.trim(),
	};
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
			"List household items with server-side filters. Pass ONLY filters required by the user's request in the filters array; use an empty array to list without filters. Examples: overdue items => [{field:'due',value:'overdue'}]; my overdue items => [{field:'due',value:'overdue'},{field:'assignee',value:'me'}]; this week => [{field:'window',value:'this_week'}]; before Sunday => [{field:'dateRange',text:'before Sunday',dateField:'primary'}]; search school fees => [{field:'query',value:'school fees'}]. Date ranges accept natural-language text only; never supply epochs. Use this before answering questions about due dates, upcoming work, current tasks, item search, dismissed/restorable items, or who owns what. Returned items include timingText in the household timezone; for a single matching item, include that timingText plus useful status/summary/location/owner details in the answer. Any first-person ownership wording ('my', 'mine', 'for me', 'what do I have', 'what have I got') requires an assignee='me' filter. For bulk writes, call this with the narrowest matching filters and only pass explicit returned item ids to a bulk proposal; if hasMore/truncated is true, ask the user to narrow the request.",
		inputSchema: z.object({
			filters: z
				.array(zListItemsFilter)
				.max(12)
				.describe(
					"Only explicit filters needed for this request. Do not add placeholder or default filters.",
				),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			const parsed = listItemsArgsFromFilters(input.filters);
			const { args } = parsed;
			let dateRange = parsed.dateRange;
			const inheritedScope = inheritedListScope(options?.messages ?? []);
			if (inheritedScope) {
				delete args.due;
				delete args.window;
				delete args.dateFrom;
				delete args.dateTo;
				delete args.dateField;
				dateRange = undefined;
				if ("due" in inheritedScope) args.due = inheritedScope.due;
				if ("window" in inheritedScope) args.window = inheritedScope.window;
				if ("dateRange" in inheritedScope) {
					dateRange = inheritedScope.dateRange;
				}
			}
			if (dateRange) {
				const dateField = dateFieldForLatestUser(
					options?.messages ?? [],
					dateRange.dateField,
				);
				const resolved = await ctx.runQuery(
					internal.assistant.resolveItemTimingForTool,
					{
						componentThreadId: ctx.threadId,
						text: dateRange.text,
						mode: dateField === "start" ? "start" : "due",
					},
				);
				if (
					typeof resolved.rangeStartAt !== "number" ||
					typeof resolved.rangeEndAt !== "number"
				) {
					return {
						status: "needs_clarification",
						message: `I couldn't resolve "${dateRange.text}" to a date range. Ask the user to clarify.`,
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
			"Parse a natural-language instruction into item drafts, then create a pending create-items proposal. This never writes items directly. `assignment.mode` MUST be `current_user` when the user does not name an assignee; use `unassigned` only when they explicitly ask for no owner. To assign to another household member, use mode='member' with their name. If different items should go to different owners, make separate createItemsFromText calls.",
		inputSchema: z.object({
			text: z.string(),
			assignment: zAssistantOwnerSelection,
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
				input.assignment,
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
			"Create a pending proposal to update editable non-timing, non-owner item fields. Pass ONLY requested edits in `changes`. Timing fields are intentionally unavailable: use rescheduleItem. Owner changes must use assignItem or assignItemByName. This never mutates directly.",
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
					]),
				)
				.min(1),
		}),
		execute: async (ctx, input, options): Promise<unknown> => {
			if (!ctx.threadId) throw new Error("Missing assistant thread context");
			const changes = editableArgsFromChanges(input.changes);
			return await ctx.runMutation(
				internal.assistant.createUpdateItemProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemId: input.itemId as Id<"items">,
					fields: changes.fields ?? {},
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
			"Create one pending proposal to assign or unassign multiple confirmed items. First call listItems with narrow filters, make sure hasMore/truncated is false, and pass only explicit returned item ids. Use owner.mode='current_user' for me/myself, 'unassigned' to clear, or 'member' with a household member name.",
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
			"Create one pending proposal to apply the same edit to multiple confirmed items. Pass ONLY requested edits as entries in `changes`. For a shared due/start change, use a timingText change containing the user's exact natural-language phrase; the server resolves it in the household timezone. Never calculate epoch timestamps. Use bulkAssignItems for owner changes and listItems first with narrow filters; do not use this if listItems returned hasMore/truncated.",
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
			return await ctx.runMutation(
				internal.assistant.createBulkItemActionProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					itemIds: input.itemIds as Id<"items">[],
					operation: "updateFields",
					fields: changes.fields,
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
			"Revise a still-PENDING (unconfirmed) proposal before the user confirms it. Use this INSTEAD of assignItem/updateItem when the target is a proposal that hasn't been confirmed yet. Call listPendingProposals first. Pass ONLY requested edits as entries in `changes`. For owner changes, use owner mode='current_user', 'unassigned', or 'member' with a name; never copy raw ids from the proposal. For timing, use a timingText change containing the user's exact phrase; never calculate epochs. Set draftIndexes=null to edit every draft, or pass selected indexes. This never writes directly. When the result includes resolvedTimingText/responseInstruction, use that exact result in your response and ignore dates inferred in your tool arguments.",
		inputSchema: z.object({
			proposalId: z.string(),
			changes: z.array(zAssistantItemChange).min(1),
			draftIndexes: z.array(z.number().int().nonnegative()).nullable(),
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
			return await ctx.runMutation(
				internal.assistant.revisePendingProposalFromTool,
				{
					componentThreadId: ctx.threadId,
					componentMessageId: requireAssistantToolMessageId(ctx),
					toolCallId: options.toolCallId,
					proposalId: input.proposalId as Id<"assistantProposals">,
					ownerUserId: owner?.ownerUserId,
					fields: changes.fields,
					timingText: changes.timingText,
					draftIndexes: input.draftIndexes ?? undefined,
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
