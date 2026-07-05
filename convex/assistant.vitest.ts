import { register as registerAgentComponent } from "@convex-dev/agent/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
	buildAssistantContextMessages,
	CURRENT_TURN_CONTEXT_INSTRUCTION,
	getAssistantAgent,
} from "./lib/assistant_agent";
import {
	getAssistantContextOptions,
	getAssistantToolMessageId,
	requireAssistantToolMessageId,
} from "./lib/assistant_shared";
import {
	itemTools,
	normalizeAssistantToolEditableFields,
	normalizeAssistantToolOwnerName,
	normalizeAssistantToolOwnerUserId,
} from "./lib/assistant_tools";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

const openRouterStreamChunk = (chunk: Record<string, unknown>) =>
	`data: ${JSON.stringify(chunk)}\n\n`;

const openRouterStreamResponse = ({
	text,
	usage = {
		prompt_tokens: 7,
		completion_tokens: 4,
		total_tokens: 11,
	},
}: {
	text: string;
	usage?: {
		prompt_tokens: number;
		completion_tokens: number;
		total_tokens: number;
	};
}) => {
	const encoder = new TextEncoder();
	const chunks = [
		openRouterStreamChunk({
			id: "chatcmpl-test",
			model: "openai/gpt-4.1-mini",
			choices: [
				{
					index: 0,
					delta: { role: "assistant", content: text },
					finish_reason: null,
				},
			],
		}),
		openRouterStreamChunk({
			id: "chatcmpl-test",
			model: "openai/gpt-4.1-mini",
			choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
			usage,
		}),
		"data: [DONE]\n\n",
	];
	return new Response(
		new ReadableStream({
			start(controller) {
				for (const chunk of chunks) {
					controller.enqueue(encoder.encode(chunk));
				}
				controller.close();
			},
		}),
		{
			status: 200,
			headers: { "content-type": "text/event-stream" },
		},
	);
};

const openRouterErrorResponse = () =>
	new Response(JSON.stringify({ error: { message: "unauthorized" } }), {
		status: 401,
		headers: { "content-type": "application/json" },
	});

function createTest() {
	const t = convexTest(schema, modules);
	registerAgentComponent(t);
	return t;
}

function requireProposalId(result: unknown): Id<"assistantProposals"> {
	if (
		typeof result !== "object" ||
		result === null ||
		typeof (result as { proposalId?: unknown }).proposalId !== "string"
	) {
		throw new Error("Expected proposal result");
	}
	return (result as { proposalId: Id<"assistantProposals"> }).proposalId;
}

const seedHousehold = async (
	t: ReturnType<typeof convexTest>,
	now: number,
	args: {
		name?: string;
		aiUsageCap?: "unlimited" | number;
	} = {},
) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: `${args.name ?? "Planner"} User`,
			tokenIdentifier: `test|assistant-${args.name ?? "planner"}-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: args.name ?? "Home",
			timezone: "Asia/Singapore",
			createdBy: userId,
			aiUsageCap: args.aiUsageCap ?? "unlimited",
			createdAt: now,
			updatedAt: now,
		});
		await ctx.db.insert("householdMembers", {
			householdId,
			userId,
			role: "owner",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});
		return { userId, householdId };
	});

const seedHouseholdMember = async (
	t: ReturnType<typeof convexTest>,
	args: {
		householdId: Id<"households">;
		now: number;
		name: string;
		email?: string;
	},
) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: args.name,
			email: args.email,
			tokenIdentifier: `test|member-${args.name}-${args.now}`,
			createdAt: args.now,
			updatedAt: args.now,
		});
		await ctx.db.insert("householdMembers", {
			householdId: args.householdId,
			userId,
			userName: args.name,
			userEmail: args.email,
			role: "member",
			status: "active",
			createdAt: args.now,
			joinedAt: args.now,
		});
		return userId;
	});

async function createAssistantThread(
	t: ReturnType<typeof createTest>,
	userId: Id<"users">,
) {
	const threadId = await t
		.withIdentity(asUserIdentity(userId))
		.mutation(api.assistant.createThread, {});
	const thread = await t.run(
		async (ctx) => await ctx.db.get(threadId as Id<"assistantThreads">),
	);
	if (!thread) throw new Error("Expected assistant thread");
	return { threadId, componentThreadId: thread.componentThreadId };
}

async function seedItem(
	t: ReturnType<typeof convexTest>,
	args: {
		householdId: Id<"households">;
		title: string;
		now: number;
		ownerUserId?: Id<"users">;
		status?: "new" | "active" | "done" | "dismissed";
		actionability?: "action" | "fyi";
		type?:
			| "task"
			| "event"
			| "deadline"
			| "payment"
			| "form"
			| "pickup"
			| "bring"
			| "other";
		dueAt?: number;
		startAt?: number;
		endAt?: number;
		allDay?: boolean;
		summary?: string;
		location?: string;
		evidenceText?: string;
	},
) {
	return await t.run(async (ctx) =>
		ctx.db.insert("items", {
			householdId: args.householdId,
			ownerUserId: args.ownerUserId,
			status: args.status ?? "new",
			actionability: args.actionability ?? "action",
			type: args.type ?? "task",
			origin: "ai",
			changeState: "none",
			needsReview: false,
			title: args.title,
			summary: args.summary,
			location: args.location,
			evidenceText: args.evidenceText,
			dueAt: args.dueAt,
			startAt: args.startAt,
			endAt: args.endAt,
			allDay: args.allDay,
			primaryDateAt: args.startAt ?? args.dueAt,
			visiblePrimaryDateAt:
				args.status === "dismissed" ? undefined : (args.startAt ?? args.dueAt),
			createdAt: args.now,
			updatedAt: args.now,
		}),
	);
}

async function seedCandidate(
	t: ReturnType<typeof convexTest>,
	args: {
		householdId: Id<"households">;
		title: string;
		now: number;
		status?: "pendingReview" | "promoted" | "dismissed";
	},
) {
	return await t.run(async (ctx) => {
		const sourceId = await ctx.db.insert("sources", {
			householdId: args.householdId,
			kind: "manual",
			status: "active",
			createdAt: args.now,
			updatedAt: args.now,
		});
		const messageId = await ctx.db.insert("messages", {
			householdId: args.householdId,
			sourceId,
			status: "needsReview",
			contentTruncated: false,
			hasAttachments: false,
			attachmentCount: 0,
			receivedAt: args.now,
		});
		const runId = await ctx.db.insert("messageExtractionRuns", {
			messageId,
			householdId: args.householdId,
			sourceId,
			provider: "test",
			model: "test-model",
			promptVersion: "v1",
			inputHash: "hash",
			status: "completed",
			startedAt: args.now,
			finishedAt: args.now,
			candidateCount: 1,
		});
		const status = args.status ?? "pendingReview";
		return ctx.db.insert("extractionCandidates", {
			householdId: args.householdId,
			sourceId,
			messageId,
			runId,
			status,
			actionability: "action",
			itemType: "form",
			title: args.title,
			requiresReview: status === "pendingReview",
			sourceFingerprint: `${args.title}-${args.now}`,
			createdAt: args.now,
			updatedAt: args.now,
		});
	});
}

beforeEach(() => {
	vi.stubEnv("OPENROUTER_API_KEY", "test-openrouter-key");
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
});

describe("assistant tool context", () => {
	test("treats previous tool results as historical rather than current state", () => {
		expect(getAssistantContextOptions()).toMatchObject({
			excludeToolMessages: true,
		});
		expect(getAssistantAgent().options.instructions).toContain(
			"call the appropriate read tool again in that same turn",
		);
		expect(getAssistantAgent().options.instructions).toContain(
			"call rescheduleItem with the user's timing phrase exactly as written",
		);
		expect(getAssistantAgent().options.instructions).toContain(
			"requires ownership='mine', including when combined with due/window/dateRange fields",
		);
		expect(getAssistantAgent().options.instructions).toContain(
			"Never calculate or invent epoch timestamps",
		);
		expect(getAssistantAgent().options.instructions).toContain(
			"Set only other fields required by the request",
		);
		expect(itemTools.rescheduleItem).toBeDefined();
		expect(getAssistantAgent().options.contextHandler).toEqual(
			expect.any(Function),
		);
	});

	test("places the current-turn proposal rule immediately before the latest prompt", () => {
		const messages = buildAssistantContextMessages({
			search: [],
			recent: [
				{
					role: "user",
					content: "Assign electricity bill to me.",
				},
				{
					role: "assistant",
					content:
						"I created a proposal for reassigning electricity bill to you.",
				},
			],
			inputMessages: [],
			inputPrompt: [
				{
					role: "user",
					content: "Assign electricity bill to Jordan.",
				},
			],
			existingResponses: [],
		});

		expect(messages).toEqual([
			expect.objectContaining({ role: "user" }),
			expect.objectContaining({ role: "assistant" }),
			{
				role: "system",
				content: CURRENT_TURN_CONTEXT_INSTRUCTION,
			},
			{
				role: "user",
				content: "Assign electricity bill to Jordan.",
			},
		]);
	});

	test("uses the Agent prompt message id when the legacy message id is absent", () => {
		expect(getAssistantToolMessageId({ promptMessageId: "prompt-msg" })).toBe(
			"prompt-msg",
		);
		expect(
			requireAssistantToolMessageId({ promptMessageId: "prompt-msg" }),
		).toBe("prompt-msg");
	});

	test("prefers the legacy message id and fails closed when no tool message id exists", () => {
		expect(
			getAssistantToolMessageId({
				messageId: "legacy-msg",
				promptMessageId: "prompt-msg",
			}),
		).toBe("legacy-msg");
		expect(() => requireAssistantToolMessageId({})).toThrow(
			"Missing assistant tool message context",
		);
	});
});

describe("assistant tool input normalization", () => {
	test("maps only explicit list filters to the backend query", async () => {
		const runQuery = vi.fn(async (_ref: unknown, args: unknown) => args);
		const listTool = itemTools.listItems as unknown as {
			execute: (
				this: {
					ctx: {
						threadId: string;
						runQuery: typeof runQuery;
					};
				},
				input: {
					ownership: "mine";
					due: "overdue";
					query: string;
				},
			) => Promise<unknown>;
		};

		const result = await listTool.execute.call(
			{
				ctx: {
					threadId: "component-thread",
					runQuery,
				},
			},
			{
				ownership: "mine",
				due: "overdue",
				query: "  school fees  ",
			},
		);

		expect(result).toEqual({
			componentThreadId: "component-thread",
			due: "overdue",
			assignee: "me",
			query: "school fees",
		});
	});

	test("resolves natural-language list ranges server-side", async () => {
		const runQuery = vi
			.fn()
			.mockResolvedValueOnce({
				rangeStartAt: Date.parse("2026-06-12T00:00:00+08:00"),
				rangeEndAt: Date.parse("2026-06-13T23:59:59.999+08:00"),
			})
			.mockImplementation(async (_ref: unknown, args: unknown) => args);
		const listTool = itemTools.listItems as unknown as {
			execute: (
				this: {
					ctx: {
						threadId: string;
						runQuery: typeof runQuery;
					};
				},
				input: {
					ownership: "household";
					dateRange: {
						text: string;
						dateField?: "primary";
					};
				},
			) => Promise<unknown>;
		};

		const result = await listTool.execute.call(
			{
				ctx: {
					threadId: "component-thread",
					runQuery,
				},
			},
			{
				ownership: "household",
				dateRange: {
					text: "before Sunday",
				},
			},
		);

		expect(result).toMatchObject({
			componentThreadId: "component-thread",
			dateFrom: Date.parse("2026-06-12T00:00:00+08:00"),
			dateTo: Date.parse("2026-06-13T23:59:59.999+08:00"),
			dateField: "primary",
		});
	});

	test("normalizes clear-owner strings from tool inputs", () => {
		expect(normalizeAssistantToolOwnerUserId("null")).toBeNull();
		expect(normalizeAssistantToolOwnerUserId(" unassigned ")).toBeNull();
		expect(normalizeAssistantToolOwnerUserId("user_123")).toBe("user_123");
		expect(normalizeAssistantToolOwnerUserId(undefined)).toBeUndefined();
		expect(normalizeAssistantToolOwnerName(" null ")).toBeNull();
		expect(normalizeAssistantToolOwnerName(" Jordan ")).toBe("Jordan");
		expect(
			normalizeAssistantToolEditableFields({
				title: "Pay school fees",
				ownerUserId: "null",
			}),
		).toEqual({
			title: "Pay school fees",
			ownerUserId: null,
		});
	});

	test("resolves an explicit unassigned selector before the assign mutation", async () => {
		const runMutation = vi.fn(async (_ref: unknown, args: unknown) => args);
		const assignTool = itemTools.assignItem as unknown as {
			execute: (
				this: {
					ctx: {
						threadId: string;
						promptMessageId: string;
						runMutation: typeof runMutation;
					};
				},
				input: { itemId: string; owner: { mode: "unassigned" } },
				options: { toolCallId: string },
			) => Promise<unknown>;
		};

		const result = await assignTool.execute.call(
			{
				ctx: {
					threadId: "component-thread",
					promptMessageId: "prompt-message",
					runMutation,
				},
			},
			{ itemId: "item_123", owner: { mode: "unassigned" } },
			{ toolCallId: "tool-unassign" },
		);

		expect(runMutation).toHaveBeenCalledWith(
			internal.assistant.createAssignProposalFromTool,
			expect.objectContaining({
				componentThreadId: "component-thread",
				componentMessageId: "prompt-message",
				toolCallId: "tool-unassign",
				itemId: "item_123",
				ownerUserId: null,
			}),
		);
		expect(result).toMatchObject({ ownerUserId: null });
	});

	test("assigns unqualified create drafts to the current Ask user", async () => {
		const runQuery = vi
			.fn()
			.mockResolvedValueOnce({
				threadId: "assistant-thread",
				componentThreadId: "component-thread",
				userId: "current-user",
				householdId: "household-123",
			})
			.mockResolvedValueOnce([
				{
					userId: "current-user",
					userName: "Planner",
					isCurrentUser: true,
				},
			]);
		const runAction = vi.fn(async () => ({
			status: "ok",
			drafts: [
				{
					actionability: "action",
					type: "task",
					title: "Book Maya dentist",
					summary: null,
					location: null,
					ownerUserId: null,
					dueAt: null,
					startAt: null,
					endAt: null,
					allDay: null,
					confidenceScore: null,
					requiresReview: false,
					ambiguousTimingText: null,
					evidenceText: null,
				},
			],
		}));
		const runMutation = vi.fn(async () => ({
			proposalId: "proposal-123",
			summary: "Created a pending proposal to add 1 item.",
		}));
		const createTool = itemTools.createItemsFromText as unknown as {
			execute: (
				this: {
					ctx: {
						threadId: string;
						promptMessageId: string;
						runQuery: typeof runQuery;
						runAction: typeof runAction;
						runMutation: typeof runMutation;
					};
				},
				input: {
					text: string;
					assignment?: { mode: "current_user" };
				},
				options: { toolCallId: string },
			) => Promise<unknown>;
		};

		const result = await createTool.execute.call(
			{
				ctx: {
					threadId: "component-thread",
					promptMessageId: "prompt-message",
					runQuery,
					runAction,
					runMutation,
				},
			},
			{
				text: "Add book Maya dentist next Tuesday after school",
			},
			{ toolCallId: "tool-create" },
		);

		expect(runMutation).toHaveBeenCalledWith(
			internal.assistant.createCreateItemsProposalFromTool,
			expect.objectContaining({
				drafts: [
					expect.objectContaining({
						title: "Book Maya dentist",
						ownerUserId: "current-user",
					}),
				],
			}),
		);
		expect(result).toMatchObject({
			status: "proposal",
			assignment: "current_user",
		});
	});

	test("maps only requested pending-proposal changes", async () => {
		const runQuery = vi.fn(async () => [
			{
				userId: "current-user",
				userName: "Planner",
				isCurrentUser: true,
			},
		]);
		const runMutation = vi.fn(async (_ref: unknown, args: unknown) => args);
		const reviseTool = itemTools.revisePendingProposal as unknown as {
			execute: (
				this: {
					ctx: {
						threadId: string;
						promptMessageId: string;
						runQuery: typeof runQuery;
						runMutation: typeof runMutation;
					};
				},
				input: {
					proposalId: string;
					changes: Array<{
						field: "owner";
						value: { mode: "current_user" };
					}>;
					draftIndexes?: number[];
				},
				options: { toolCallId: string },
			) => Promise<unknown>;
		};

		const result = await reviseTool.execute.call(
			{
				ctx: {
					threadId: "component-thread",
					promptMessageId: "prompt-message",
					runQuery,
					runMutation,
				},
			},
			{
				proposalId: "proposal-123",
				changes: [{ field: "owner", value: { mode: "current_user" } }],
			},
			{ toolCallId: "tool-revise" },
		);

		expect(result).toMatchObject({
			componentThreadId: "component-thread",
			componentMessageId: "prompt-message",
			toolCallId: "tool-revise",
			proposalId: "proposal-123",
			ownerUserId: "current-user",
			fields: undefined,
			timingText: undefined,
			draftIndexes: undefined,
		});
	});

	test("keeps a time-only revision on the pending proposal date", async () => {
		const runMutation = vi.fn(async (_ref: unknown, args: unknown) => args);
		const reviseTool = itemTools.revisePendingProposal as unknown as {
			execute: (
				this: {
					ctx: {
						threadId: string;
						promptMessageId: string;
						runMutation: typeof runMutation;
					};
				},
				input: {
					proposalId: string;
					changes: Array<{ field: "timingText"; value: string }>;
					draftIndexes: number[];
				},
				options: {
					toolCallId: string;
					messages: Array<{ role: "user"; content: string }>;
				},
			) => Promise<unknown>;
		};

		const result = await reviseTool.execute.call(
			{
				ctx: {
					threadId: "component-thread",
					promptMessageId: "prompt-message",
					runMutation,
				},
			},
			{
				proposalId: "proposal-123",
				changes: [{ field: "timingText", value: "Friday at 5pm" }],
				draftIndexes: [0],
			},
			{
				toolCallId: "tool-revise-time",
				messages: [
					{
						role: "user",
						content: "Make it 5pm and assign it to Jordan.",
					},
				],
			},
		);

		expect(result).toMatchObject({
			proposalId: "proposal-123",
			timingText: "5pm",
			draftIndexes: [0],
		});
	});
});

describe("assistant threads", () => {
	test("creates one private thread per user and active household", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);

		const firstThreadId = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.createThread, {});
		const secondThreadId = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.createThread, {});
		const threads = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.assistant.listThreads, {});

		expect(secondThreadId).toBe(firstThreadId);
		expect(threads).toHaveLength(1);
		expect(threads[0]).toMatchObject({
			_id: firstThreadId,
			userId,
			householdId,
		});
		expect(threads[0]?.componentThreadId).toEqual(expect.any(String));
	});
});

describe("assistant proposals", () => {
	test("keeps update proposals pending until confirm and re-confirm is a no-op", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { threadId, componentThreadId } = await createAssistantThread(
			t,
			userId,
		);
		const itemId = await seedItem(t, {
			householdId,
			title: "Original title",
			now,
		});

		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createUpdateItemProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-update",
				toolCallId: "tool-update",
				itemId,
				fields: {
					title: "Proposed title",
					summary: "Proposed summary",
				},
			});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.title).toBe("Original title");
			const proposals = await ctx.db
				.query("assistantProposals")
				.withIndex("by_threadId", (q) => q.eq("threadId", threadId))
				.take(10);
			expect(proposals).toHaveLength(1);
			expect(proposals[0]).toMatchObject({
				status: "pending",
				kind: "updateItem",
				targetItemId: itemId,
			});
		});

		const applied = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: proposal.proposalId,
				editedPayload: {
					fields: {
						title: "Final title",
						summary: "Final summary",
					},
				},
			});
		const reapplied = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: proposal.proposalId,
			});

		expect(applied).toEqual({
			status: "applied",
			resultItemIds: [itemId],
		});
		expect(reapplied).toEqual(applied);
		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item).toMatchObject({
				title: "Final title",
				summary: "Final summary",
			});
			const events = await ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
				.take(10);
			expect(events).toHaveLength(1);
			expect(events[0]?.eventType).toBe("edited");
			const storedProposal = await ctx.db.get(
				proposal.proposalId as Id<"assistantProposals">,
			);
			expect(storedProposal).toMatchObject({
				status: "applied",
				resultItemIds: [itemId],
			});
		});
	});

	test("preserves an item's local time when a reschedule only names a new day", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-10T08:00:00+08:00");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const originalStartAt = Date.parse("2026-06-11T19:00:00+08:00");
		const originalEndAt = Date.parse("2026-06-11T20:00:00+08:00");
		const itemId = await seedItem(t, {
			householdId,
			title: "Dentist appointment",
			type: "event",
			startAt: originalStartAt,
			endAt: originalEndAt,
			allDay: false,
			now,
		});

		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createRescheduleItemProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-reschedule",
				toolCallId: "tool-reschedule",
				itemId,
				timingText: "Friday",
			});

		expect(proposal).toMatchObject({
			status: "proposal",
			preservedTime: true,
		});
		if (proposal.status !== "proposal") {
			throw new Error("Expected a reschedule proposal");
		}
		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.startAt).toBe(originalStartAt);
			const storedProposal = await ctx.db.get(proposal.proposalId);
			expect(storedProposal?.payload).toEqual({
				itemId,
				fields: {
					startAt: Date.parse("2026-06-12T19:00:00+08:00"),
					endAt: Date.parse("2026-06-12T20:00:00+08:00"),
					allDay: false,
				},
			});
		});

		await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: proposal.proposalId,
			});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item).toMatchObject({
				startAt: Date.parse("2026-06-12T19:00:00+08:00"),
				endAt: Date.parse("2026-06-12T20:00:00+08:00"),
			});
			expect(item?.allDay).toBeUndefined();
		});
	});

	test("keeps a time-only update revision on the pending proposal date", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-12T02:00:00+08:00");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const itemId = await seedItem(t, {
			householdId,
			title: "Dentist appointment",
			type: "event",
			startAt: Date.parse("2026-06-12T12:00:00+08:00"),
			endAt: Date.parse("2026-06-12T13:00:00+08:00"),
			allDay: false,
			now,
		});

		const original = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createRescheduleItemProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-next-friday",
				toolCallId: "tool-next-friday",
				itemId,
				timingText: "next Friday at 2pm",
			});
		if (original.status !== "proposal") {
			throw new Error("Expected a reschedule proposal");
		}

		const revised = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.revisePendingProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-change-time",
				toolCallId: "tool-change-time",
				proposalId: original.proposalId,
				timingText: "3:30pm",
			});
		const revisedProposalId = requireProposalId(revised);

		expect(revised).toMatchObject({
			status: "proposal",
			resolvedTimingText:
				"Starts Friday, June 19, 2026 at 3:30 PM; ends Friday, June 19, 2026 at 4:30 PM",
			responseInstruction: expect.stringContaining(
				"Starts Friday, June 19, 2026 at 3:30 PM",
			),
		});
		const pending = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});
		expect(pending).toMatchObject([
			{
				proposalId: revisedProposalId,
				targetTitle: "Dentist appointment",
				timingText:
					"Starts Friday, June 19, 2026 at 3:30 PM; ends Friday, June 19, 2026 at 4:30 PM",
				fields: {
					startAt: Date.parse("2026-06-19T15:30:00+08:00"),
					endAt: Date.parse("2026-06-19T16:30:00+08:00"),
					allDay: false,
				},
			},
		]);
	});

	test("persists applied create confirmations as assistant messages", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId } = await seedHousehold(t, now);
		const { threadId, componentThreadId } = await createAssistantThread(
			t,
			userId,
		);
		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createCreateItemsProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-create",
				toolCallId: "tool-create",
				text: "Add pay school fees Friday",
				drafts: [
					{
						actionability: "action",
						type: "task",
						title: "Pay school fees",
						summary: null,
						location: null,
						dueAt: null,
						startAt: null,
						endAt: null,
						allDay: null,
						confidenceScore: null,
						requiresReview: false,
						ambiguousTimingText: null,
						evidenceText: null,
					},
				],
			});

		const applied = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: proposal.proposalId,
			});

		expect(applied).toMatchObject({
			status: "applied",
			resultItemIds: [expect.any(String)],
		});
		const messages = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.assistant.listMessages, {
				threadId,
				paginationOpts: { cursor: null, numItems: 10 },
			});
		const acknowledgement = messages.page.find(
			(message) => message.text === 'Done — I added 1 item: "Pay school fees".',
		);
		expect(acknowledgement).toMatchObject({
			message: { role: "assistant" },
		});
	});

	test("assigns the owner carried on a create draft to the created item", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createCreateItemsProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-create-owner",
				toolCallId: "tool-create-owner",
				text: "Add pay school fees Friday and assign it to me",
				drafts: [
					{
						actionability: "action",
						type: "task",
						title: "Pay school fees",
						summary: null,
						location: null,
						ownerUserId: userId,
						dueAt: null,
						startAt: null,
						endAt: null,
						allDay: null,
						confidenceScore: null,
						requiresReview: false,
						ambiguousTimingText: null,
						evidenceText: null,
					},
				],
			});

		const applied = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: proposal.proposalId,
			});

		expect(applied.status).toBe("applied");
		const [createdItemId] = applied.resultItemIds ?? [];
		const item = await t.run(async (ctx) =>
			ctx.db.get(createdItemId as Id<"items">),
		);
		expect(item?.ownerUserId).toBe(userId);
	});

	test("carries kid tags on create drafts through confirm, accepting untagged drafts", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const asUser = t.withIdentity(asUserIdentity(userId));
		await asUser.mutation(api.kids.create, { householdId, name: "Maya" });
		const [kid] = await asUser.query(api.kids.list, { householdId });
		const baseDraft = {
			actionability: "action",
			type: "task",
			title: "Pack tennis racket",
			summary: null,
			location: null,
			dueAt: null,
			startAt: null,
			endAt: null,
			allDay: null,
			confidenceScore: null,
			requiresReview: false,
			ambiguousTimingText: null,
			evidenceText: null,
		} as const;
		// Quickcreate drafts always carry kidId (null when no kid was named), so
		// the proposal validator must accept both tagged and null-tagged drafts.
		const proposal = await asUser.mutation(
			internal.assistant.createCreateItemsProposalFromTool,
			{
				componentThreadId,
				componentMessageId: "msg-create-kid",
				toolCallId: "tool-create-kid",
				text: "Pack tennis racket for Maya, buy sunscreen",
				drafts: [
					{ ...baseDraft, kidId: kid!._id },
					{ ...baseDraft, title: "Buy sunscreen", kidId: null },
				],
			},
		);

		const applied = await asUser.mutation(api.assistant.confirmProposal, {
			proposalId: proposal.proposalId,
		});

		expect(applied.status).toBe("applied");
		const [taggedItemId, untaggedItemId] = applied.resultItemIds ?? [];
		const taggedItem = await t.run(async (ctx) =>
			ctx.db.get(taggedItemId as Id<"items">),
		);
		const untaggedItem = await t.run(async (ctx) =>
			ctx.db.get(untaggedItemId as Id<"items">),
		);
		expect(taggedItem?.kidId).toBe(kid!._id);
		expect(untaggedItem?.kidId).toBeUndefined();
	});

	test("resolveKidForTool matches aliases case-insensitively and lists kids on a miss", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const asUser = t.withIdentity(asUserIdentity(userId));
		await asUser.mutation(api.kids.create, {
			householdId,
			name: "Maya",
			aliases: ["May"],
		});
		const [kid] = await asUser.query(api.kids.list, { householdId });

		const resolved = await asUser.query(internal.assistant.resolveKidForTool, {
			componentThreadId,
			kidName: "may",
		});
		expect(resolved).toEqual({
			status: "ok",
			kidId: kid!._id,
			kidName: "Maya",
		});

		const missed = await asUser.query(internal.assistant.resolveKidForTool, {
			componentThreadId,
			kidName: "Bob",
		});
		expect(missed).toMatchObject({ status: "needs_clarification" });
		expect((missed as { message: string }).message).toContain('"Maya"');
	});

	test("updateItem kid change tags and clears the kid on a confirmed item", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const asUser = t.withIdentity(asUserIdentity(userId));
		await asUser.mutation(api.kids.create, { householdId, name: "Maya" });
		const [kid] = await asUser.query(api.kids.list, { householdId });
		const itemId = await seedItem(t, {
			householdId,
			title: "Swimming lesson",
			now,
		});

		const tagProposal = await asUser.mutation(
			internal.assistant.createUpdateItemProposalFromTool,
			{
				componentThreadId,
				componentMessageId: "msg-kid-tag",
				toolCallId: "tool-kid-tag",
				itemId,
				fields: { kidId: kid!._id },
			},
		);
		await asUser.mutation(api.assistant.confirmProposal, {
			proposalId: requireProposalId(tagProposal),
		});
		let item = await t.run(async (ctx) => ctx.db.get(itemId));
		expect(item?.kidId).toBe(kid!._id);

		const clearProposal = await asUser.mutation(
			internal.assistant.createUpdateItemProposalFromTool,
			{
				componentThreadId,
				componentMessageId: "msg-kid-clear",
				toolCallId: "tool-kid-clear",
				itemId,
				fields: { kidId: null },
			},
		);
		await asUser.mutation(api.assistant.confirmProposal, {
			proposalId: requireProposalId(clearProposal),
		});
		item = await t.run(async (ctx) => ctx.db.get(itemId));
		expect(item?.kidId).toBeUndefined();
	});

	test("updateItem tool resolves a kid-name change into a kidId field", async () => {
		const runQuery = vi.fn(async () => ({
			status: "ok",
			kidId: "kid-123",
			kidName: "Maya",
		}));
		const runMutation = vi.fn(async () => ({
			status: "proposal",
			proposalId: "proposal-123",
		}));
		const updateTool = itemTools.updateItem as unknown as {
			execute: (
				this: {
					ctx: {
						threadId: string;
						promptMessageId: string;
						runQuery: typeof runQuery;
						runMutation: typeof runMutation;
					};
				},
				input: {
					itemId: string;
					changes: Array<{ field: string; value: unknown }>;
				},
				options: { toolCallId: string },
			) => Promise<unknown>;
		};
		const ctx = {
			threadId: "component-thread",
			promptMessageId: "prompt-message",
			runQuery,
			runMutation,
		};

		await updateTool.execute.call(
			{ ctx },
			{ itemId: "item-1", changes: [{ field: "kid", value: "Maya" }] },
			{ toolCallId: "tool-kid" },
		);
		expect(runQuery).toHaveBeenCalledWith(
			internal.assistant.resolveKidForTool,
			{ componentThreadId: "component-thread", kidName: "Maya" },
		);
		expect(runMutation).toHaveBeenCalledWith(
			internal.assistant.createUpdateItemProposalFromTool,
			expect.objectContaining({ fields: { kidId: "kid-123" } }),
		);

		// A null kid change clears the tag without a roster lookup.
		runQuery.mockClear();
		runMutation.mockClear();
		await updateTool.execute.call(
			{ ctx },
			{ itemId: "item-1", changes: [{ field: "kid", value: null }] },
			{ toolCallId: "tool-kid-clear" },
		);
		expect(runQuery).not.toHaveBeenCalled();
		expect(runMutation).toHaveBeenCalledWith(
			internal.assistant.createUpdateItemProposalFromTool,
			expect.objectContaining({ fields: { kidId: null } }),
		);
	});

	test("assignItemByName explains that kid names are tags, not owners", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const asUser = t.withIdentity(asUserIdentity(userId));
		await asUser.mutation(api.kids.create, { householdId, name: "Maya" });
		await seedItem(t, { householdId, title: "Tennis practice", now });

		const result = await asUser.mutation(
			internal.assistant.createAssignProposalByNameFromTool,
			{
				componentThreadId,
				componentMessageId: "msg-assign-kid",
				toolCallId: "tool-assign-kid",
				itemQuery: "Tennis practice",
				ownerName: "Maya",
			},
		);
		expect(result).toMatchObject({ status: "needs_clarification" });
		expect((result as { message: string }).message).toContain("registered kid");
	});

	test("listItemsForTool filters by kidId and labels items with kidName", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const asUser = t.withIdentity(asUserIdentity(userId));
		await asUser.mutation(api.kids.create, { householdId, name: "Maya" });
		const [kid] = await asUser.query(api.kids.list, { householdId });
		const dueAt = now + 24 * 60 * 60 * 1_000;
		const mayaItemId = await seedItem(t, {
			householdId,
			title: "Swim meet",
			now,
			dueAt,
		});
		await seedItem(t, { householdId, title: "Buy groceries", now, dueAt });
		await t.run(async (ctx) => ctx.db.patch(mayaItemId, { kidId: kid!._id }));

		const result = await asUser.query(internal.assistant.listItemsForTool, {
			componentThreadId,
			kidId: kid!._id,
		});
		expect(result.items).toHaveLength(1);
		expect(result.items[0]).toMatchObject({
			title: "Swim meet",
			kidName: "Maya",
		});
	});

	test("defaults omitted create draft owners to the current user in multi-member households", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		await seedHouseholdMember(t, {
			householdId,
			now: now + 1,
			name: "Jordan",
		});
		const { componentThreadId } = await createAssistantThread(t, userId);
		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createCreateItemsProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-create-solo-default",
				toolCallId: "tool-create-solo-default",
				text: "Add pay school fees Friday",
				drafts: [
					{
						actionability: "action",
						type: "task",
						title: "Pay school fees",
						summary: null,
						location: null,
						dueAt: null,
						startAt: null,
						endAt: null,
						allDay: null,
						confidenceScore: null,
						requiresReview: false,
						ambiguousTimingText: null,
						evidenceText: null,
					},
				],
			});

		const pending = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});
		expect(pending).toMatchObject([
			{
				proposalId: proposal.proposalId,
				kind: "createItems",
				drafts: [{ title: "Pay school fees", ownerUserId: userId }],
			},
		]);

		const applied = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: proposal.proposalId,
			});

		expect(applied.status).toBe("applied");
		const [createdItemId] = applied.resultItemIds ?? [];
		const item = await t.run(async (ctx) =>
			ctx.db.get(createdItemId as Id<"items">),
		);
		expect(item?.ownerUserId).toBe(userId);
	});

	test("preserves explicit unassigned create drafts in a solo household", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createCreateItemsProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-create-solo-unassigned",
				toolCallId: "tool-create-solo-unassigned",
				text: "Add pay school fees Friday",
				drafts: [
					{
						actionability: "action",
						type: "task",
						title: "Pay school fees",
						summary: null,
						location: null,
						ownerUserId: null,
						dueAt: null,
						startAt: null,
						endAt: null,
						allDay: null,
						confidenceScore: null,
						requiresReview: false,
						ambiguousTimingText: null,
						evidenceText: null,
					},
				],
			});

		const applied = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: proposal.proposalId,
			});

		expect(applied.status).toBe("applied");
		const [createdItemId] = applied.resultItemIds ?? [];
		const item = await t.run(async (ctx) =>
			ctx.db.get(createdItemId as Id<"items">),
		);
		expect(item?.ownerUserId).toBeUndefined();
	});

	test("rejects a create draft whose owner is not an active member", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		// A user with no membership in this household must not be assignable.
		const strangerId = await t.run(async (ctx) =>
			ctx.db.insert("users", {
				name: "Stranger",
				tokenIdentifier: `test|stranger-${now}`,
				createdAt: now,
				updatedAt: now,
			}),
		);

		await expect(
			t
				.withIdentity(asUserIdentity(userId))
				.mutation(internal.assistant.createCreateItemsProposalFromTool, {
					componentThreadId,
					componentMessageId: "msg-create-bad-owner",
					toolCallId: "tool-create-bad-owner",
					text: "Add pay school fees and assign to stranger",
					drafts: [
						{
							actionability: "action",
							type: "task",
							title: "Pay school fees",
							summary: null,
							location: null,
							ownerUserId: strangerId,
							dueAt: null,
							startAt: null,
							endAt: null,
							allDay: null,
							confidenceScore: null,
							requiresReview: false,
							ambiguousTimingText: null,
							evidenceText: null,
						},
					],
				}),
		).rejects.toThrow(/active household member/);
	});

	test("revises a pending create proposal to assign the owner and supersedes the original", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		// Reproduce the reported flow: create an unassigned item, then assign it
		// "after the fact" while it is still a pending proposal (no item exists).
		const original = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createCreateItemsProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-create",
				toolCallId: "tool-create",
				text: "Add pay school fees Friday",
				drafts: [
					{
						actionability: "action",
						type: "task",
						title: "Pay school fees",
						summary: null,
						location: null,
						ownerUserId: null,
						dueAt: null,
						startAt: null,
						endAt: null,
						allDay: null,
						confidenceScore: null,
						requiresReview: false,
						ambiguousTimingText: null,
						evidenceText: null,
					},
				],
			});

		const beforeRevise = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});
		expect(beforeRevise).toMatchObject([
			{ proposalId: original.proposalId, kind: "createItems" },
		]);

		const revised = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.revisePendingProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-assign",
				toolCallId: "tool-assign",
				proposalId: original.proposalId,
				ownerUserId: userId,
			});
		const revisedProposalId = requireProposalId(revised);
		expect(revisedProposalId).not.toBe(original.proposalId);

		// The original is superseded (drops out of pending) and the fresh proposal
		// carries the owner on its draft.
		const originalDoc = await t.run(async (ctx) =>
			ctx.db.get(original.proposalId),
		);
		expect(originalDoc?.status).toBe("superseded");
		const pending = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});
		expect(pending).toMatchObject([
			{
				proposalId: revisedProposalId,
				kind: "createItems",
				drafts: [{ title: "Pay school fees", ownerUserId: userId }],
			},
		]);

		// Confirming the revised proposal creates the item already assigned.
		const applied = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: revisedProposalId,
			});
		expect(applied.status).toBe("applied");
		const [createdItemId] = applied.resultItemIds ?? [];
		const item = await t.run(async (ctx) =>
			ctx.db.get(createdItemId as Id<"items">),
		);
		expect(item?.ownerUserId).toBe(userId);
	});

	test("revises an earlier assignment proposal when the requested assignee changes", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const jordanUserId = await seedHouseholdMember(t, {
			householdId,
			now,
			name: "Jordan",
		});
		const itemId = await seedItem(t, {
			householdId,
			title: "Electricity bill",
			now,
		});
		const { componentThreadId } = await createAssistantThread(t, userId);
		const original = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createAssignProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-assign-me",
				toolCallId: "tool-assign-me",
				itemId,
				ownerUserId: userId,
			});
		const originalProposalId = requireProposalId(original);

		const beforeRevise = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});
		expect(beforeRevise).toMatchObject([
			{
				proposalId: originalProposalId,
				kind: "assign",
				targetItemId: itemId,
				targetTitle: "Electricity bill",
				ownerUserId: userId,
			},
		]);

		const revised = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.revisePendingProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-assign-jordan",
				toolCallId: "tool-assign-jordan",
				proposalId: originalProposalId,
				ownerUserId: jordanUserId,
			});
		const revisedProposalId = requireProposalId(revised);

		const originalDoc = await t.run(async (ctx) =>
			ctx.db.get(originalProposalId),
		);
		expect(originalDoc?.status).toBe("superseded");
		const pending = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});
		expect(pending).toMatchObject([
			{
				proposalId: revisedProposalId,
				kind: "assign",
				targetItemId: itemId,
				targetTitle: "Electricity bill",
				ownerUserId: jordanUserId,
			},
		]);
	});

	test("does not create an assignment proposal when the requested owner already matches", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-12T02:00:00+08:00");
		const { userId, householdId } = await seedHousehold(t, now);
		const jordanUserId = await seedHouseholdMember(t, {
			householdId,
			now,
			name: "Jordan",
		});
		const itemId = await seedItem(t, {
			householdId,
			title: "Pay electricity bill",
			now,
			ownerUserId: jordanUserId,
		});
		const { threadId, componentThreadId } = await createAssistantThread(
			t,
			userId,
		);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createAssignProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-no-op-assign",
				toolCallId: "tool-no-op-assign",
				itemId,
				ownerUserId: jordanUserId,
			});

		expect(result).toMatchObject({
			status: "already_satisfied",
			message: expect.stringContaining("already assigned"),
		});
		await t.run(async (ctx) => {
			const proposals = await ctx.db
				.query("assistantProposals")
				.withIndex("by_threadId", (q) => q.eq("threadId", threadId))
				.take(10);
			expect(proposals).toHaveLength(0);
		});
	});

	test("removes an outdated pending assignment when name-based assignment already matches stored state", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-12T02:00:00+08:00");
		const { userId, householdId } = await seedHousehold(t, now);
		const jordanUserId = await seedHouseholdMember(t, {
			householdId,
			now,
			name: "Jordan",
		});
		const itemId = await seedItem(t, {
			householdId,
			title: "Pay school library fees",
			now,
			ownerUserId: userId,
		});
		const { threadId, componentThreadId } = await createAssistantThread(
			t,
			userId,
		);
		await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createAssignProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-assign-jordan",
				toolCallId: "tool-assign-jordan",
				itemId,
				ownerUserId: jordanUserId,
			});

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createAssignProposalByNameFromTool, {
				componentThreadId,
				componentMessageId: "msg-leave-with-me",
				toolCallId: "tool-leave-with-me",
				itemQuery: "Pay school library fees",
				ownerName: "me",
			});

		expect(result).toMatchObject({
			status: "already_satisfied",
			message: expect.stringContaining("removed the outdated pending"),
		});
		await t.run(async (ctx) => {
			const proposals = await ctx.db
				.query("assistantProposals")
				.withIndex("by_threadId", (q) => q.eq("threadId", threadId))
				.collect();
			expect(proposals).toHaveLength(1);
			expect(proposals[0]?.status).toBe("superseded");
		});
	});

	test("resolves pending create timing revisions from natural language in household time", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-12T02:00:00+08:00"); // Friday
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const original = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createCreateItemsProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-create-dentist",
				toolCallId: "tool-create-dentist",
				text: "book Maya dentist next tues after school",
				drafts: [
					{
						actionability: "action",
						type: "task",
						title: "Book Maya's dentist appointment",
						summary: "After school",
						location: null,
						ownerUserId: userId,
						dueAt: null,
						startAt: null,
						endAt: null,
						allDay: null,
						confidenceScore: 0.95,
						requiresReview: true,
						ambiguousTimingText: "next tues",
						evidenceText: "book Maya dentist next tues after school",
					},
				],
			});

		const revised = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.revisePendingProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-set-time",
				toolCallId: "tool-set-time",
				proposalId: original.proposalId,
				timingText: "4pm",
			});
		const revisedProposalId = requireProposalId(revised);
		expect(revised).toMatchObject({
			status: "proposal",
			resolvedTimingText: "Due Tuesday, June 16, 2026 at 4:00 PM",
		});

		const pending = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});
		expect(pending).toMatchObject([
			{
				proposalId: revisedProposalId,
				drafts: [
					{
						dueAt: Date.parse("2026-06-16T16:00:00+08:00"),
						allDay: false,
						timingText: "Due Tuesday, June 16, 2026 at 4:00 PM",
					},
				],
			},
		]);
		const proposal = await t.run(async (ctx) => ctx.db.get(revisedProposalId));
		expect(proposal?.payload).toMatchObject({
			drafts: [
				{
					requiresReview: false,
					ambiguousTimingText: null,
				},
			],
		});
	});

	test("rejects raw model timing fields on generic update tools", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-12T02:00:00+08:00");
		const { userId, householdId } = await seedHousehold(t, now);
		const itemId = await seedItem(t, {
			householdId,
			title: "Dentist",
			now,
		});
		const { componentThreadId } = await createAssistantThread(t, userId);

		await expect(
			t
				.withIdentity(asUserIdentity(userId))
				.mutation(internal.assistant.createUpdateItemProposalFromTool, {
					componentThreadId,
					componentMessageId: "msg-raw-time",
					toolCallId: "tool-raw-time",
					itemId,
					fields: { dueAt: Date.parse("2026-06-16T16:00:00+08:00") },
				}),
		).rejects.toThrow(/timingText/);
	});

	test("reads a pending proposal title from its snapshot without the target item", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const itemId = await seedItem(t, {
			householdId,
			title: "Electricity bill",
			now,
		});
		const { componentThreadId } = await createAssistantThread(t, userId);
		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createAssignProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-snapshot-title",
				toolCallId: "tool-snapshot-title",
				itemId,
				ownerUserId: userId,
			});
		const proposalId = requireProposalId(proposal);

		await t.run(async (ctx) => ctx.db.delete(itemId));

		const pending = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});
		expect(pending).toMatchObject([
			{
				proposalId,
				targetItemId: itemId,
				targetTitle: "Electricity bill",
			},
		]);
	});

	test("lists pending proposals even after many settled thread proposals", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const itemId = await seedItem(t, {
			householdId,
			title: "Pay electricity bill",
			now,
		});
		const { threadId, componentThreadId } = await createAssistantThread(
			t,
			userId,
		);

		await t.run(async (ctx) => {
			for (let index = 0; index < 205; index += 1) {
				await ctx.db.insert("assistantProposals", {
					threadId,
					componentThreadId,
					componentMessageId: `settled-message-${index}`,
					toolCallId: `settled-tool-${index}`,
					householdId,
					actorUserId: userId,
					kind: "setStatus",
					targetItemId: itemId,
					payload: { itemId, status: "done" },
					status: "applied",
					expiresAt: now + 60_000,
					createdAt: now + index,
					appliedAt: now + index,
				});
			}
		});

		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createSetStatusProposalFromTool, {
				componentThreadId,
				componentMessageId: "pending-message",
				toolCallId: "pending-tool",
				itemId,
				status: "done",
			});
		const proposalId = requireProposalId(proposal);

		const pending = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});

		expect(pending).toHaveLength(1);
		expect(pending[0]).toMatchObject({
			proposalId,
			kind: "setStatus",
			targetItemId: itemId,
		});
	});

	test("refuses to revise a pending proposal with a non-member owner", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const strangerId = await t.run(async (ctx) =>
			ctx.db.insert("users", {
				name: "Stranger",
				tokenIdentifier: `test|stranger-${now}`,
				createdAt: now,
				updatedAt: now,
			}),
		);
		const original = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createCreateItemsProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-create",
				toolCallId: "tool-create",
				text: "Add pay school fees Friday",
				drafts: [
					{
						actionability: "action",
						type: "task",
						title: "Pay school fees",
						summary: null,
						location: null,
						dueAt: null,
						startAt: null,
						endAt: null,
						allDay: null,
						confidenceScore: null,
						requiresReview: false,
						ambiguousTimingText: null,
						evidenceText: null,
					},
				],
			});

		await expect(
			t
				.withIdentity(asUserIdentity(userId))
				.mutation(internal.assistant.revisePendingProposalFromTool, {
					componentThreadId,
					componentMessageId: "msg-assign",
					toolCallId: "tool-assign",
					proposalId: original.proposalId,
					ownerUserId: strangerId,
				}),
		).rejects.toThrow(/active household member/);
		// The original proposal stays pending and untouched.
		const originalDoc = await t.run(async (ctx) =>
			ctx.db.get(original.proposalId),
		);
		expect(originalDoc?.status).toBe("pending");
	});

	test("rejects dismiss proposals without mutating the item", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const itemId = await seedItem(t, {
			householdId,
			title: "Permission slip",
			now,
		});

		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createDismissProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-dismiss",
				toolCallId: "tool-dismiss",
				itemId,
			});
		const rejected = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.rejectProposal, {
				proposalId: proposal.proposalId,
			});

		expect(rejected).toEqual({ status: "rejected" });
		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.status).toBe("new");
			const storedProposal = await ctx.db.get(
				proposal.proposalId as Id<"assistantProposals">,
			);
			expect(storedProposal).toMatchObject({ status: "rejected" });
		});
	});

	test("expires stale proposals and blocks confirm", async () => {
		vi.useFakeTimers();
		const now = Date.parse("2026-06-03T00:00:00Z");
		vi.setSystemTime(now);
		const t = createTest();
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const itemId = await seedItem(t, {
			householdId,
			title: "School fees",
			now,
		});

		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createSetStatusProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-status",
				toolCallId: "tool-status",
				itemId,
				status: "done",
			});
		const proposalId = requireProposalId(proposal);

		vi.setSystemTime(now + 25 * 60 * 60 * 1_000);
		const expiredCount = await t.mutation(
			internal.assistant.expirePendingProposals,
			{},
		);
		const confirmed = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId,
			});

		expect(expiredCount).toBe(1);
		expect(confirmed).toEqual({
			status: "expired",
			resultItemIds: [],
		});
		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.status).toBe("new");
			const storedProposal = await ctx.db.get(
				proposal.proposalId as Id<"assistantProposals">,
			);
			expect(storedProposal).toMatchObject({
				status: "expired",
			});
		});
	});

	test("rejects cross-household proposal confirmation", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const owner = await seedHousehold(t, now, { name: "Owner Home" });
		const outsider = await seedHousehold(t, now + 1, { name: "Other Home" });
		const { componentThreadId } = await createAssistantThread(t, owner.userId);
		const itemId = await seedItem(t, {
			householdId: owner.householdId,
			title: "Dentist",
			now,
		});

		const proposal = await t
			.withIdentity(asUserIdentity(owner.userId))
			.mutation(internal.assistant.createDismissProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-cross",
				toolCallId: "tool-cross",
				itemId,
			});

		await expect(
			t
				.withIdentity(asUserIdentity(outsider.userId))
				.mutation(api.assistant.confirmProposal, {
					proposalId: proposal.proposalId,
				}),
		).rejects.toThrow();
		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			const storedProposal = await ctx.db.get(
				proposal.proposalId as Id<"assistantProposals">,
			);
			expect(item?.status).toBe("new");
			expect(storedProposal?.status).toBe("pending");
		});
	});

	test("applies bulk assignment proposals through chat confirmation without saving a duplicate acknowledgement", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const assigneeId = await seedHouseholdMember(t, {
			householdId,
			now,
			name: "Alex Parent",
		});
		const { threadId, componentThreadId } = await createAssistantThread(
			t,
			userId,
		);
		const firstItemId = await seedItem(t, {
			householdId,
			title: "Buy eggs",
			now,
		});
		const secondItemId = await seedItem(t, {
			householdId,
			title: "Take out recycling",
			now,
		});

		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createBulkItemActionProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-bulk-assign",
				toolCallId: "tool-bulk-assign",
				itemIds: [firstItemId, secondItemId],
				operation: "assign",
				ownerUserId: assigneeId,
			});
		const proposalId = requireProposalId(proposal);
		const pending = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});
		expect(pending).toMatchObject([
			{
				proposalId,
				kind: "bulkItemAction",
				operation: "assign",
				itemCount: 2,
				ownerUserId: assigneeId,
			},
		]);

		const confirmed = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.confirmPendingProposalFromTool, {
				componentThreadId,
				proposalId,
			});
		expect(confirmed).toEqual({
			status: "applied",
			resultItemIds: [firstItemId, secondItemId],
			acknowledgement: "Done — I assigned 2 items.",
		});

		await t.run(async (ctx) => {
			const first = await ctx.db.get(firstItemId);
			const second = await ctx.db.get(secondItemId);
			expect(first?.ownerUserId).toBe(assigneeId);
			expect(second?.ownerUserId).toBe(assigneeId);
		});
		const firstEvents = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemEventsForTool, {
				componentThreadId,
				itemId: firstItemId,
			});
		expect(firstEvents[0]).toMatchObject({
			itemId: firstItemId,
			eventType: "assigned",
			summary: "Assigned owner",
		});

		const messages = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.assistant.listMessages, {
				threadId,
				paginationOpts: { cursor: null, numItems: 10 },
			});
		expect(
			messages.page.some(
				(message) => message.text === "Done — I assigned 2 items.",
			),
		).toBe(false);
	});

	test("public confirm ignores editedPayload for bulk proposal targets", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const assigneeId = await seedHouseholdMember(t, {
			householdId,
			now,
			name: "Alex Parent",
		});
		const { componentThreadId } = await createAssistantThread(t, userId);
		const firstItemId = await seedItem(t, {
			householdId,
			title: "Buy eggs",
			now,
		});
		const secondItemId = await seedItem(t, {
			householdId,
			title: "Take out recycling",
			now,
		});
		const unrelatedItemId = await seedItem(t, {
			householdId,
			title: "Do not touch",
			now,
		});

		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createBulkItemActionProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-bulk-edited-payload",
				toolCallId: "tool-bulk-edited-payload",
				itemIds: [firstItemId, secondItemId],
				operation: "assign",
				ownerUserId: assigneeId,
			});
		const proposalId = requireProposalId(proposal);

		const confirmed = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId,
				editedPayload: {
					operation: "dismiss",
					itemIds: [unrelatedItemId],
					preview: [{ itemId: unrelatedItemId, title: "Do not touch" }],
				},
			});

		expect(confirmed).toEqual({
			status: "applied",
			resultItemIds: [firstItemId, secondItemId],
		});
		await t.run(async (ctx) => {
			const first = await ctx.db.get(firstItemId);
			const second = await ctx.db.get(secondItemId);
			const unrelated = await ctx.db.get(unrelatedItemId);
			expect(first?.ownerUserId).toBe(assigneeId);
			expect(second?.ownerUserId).toBe(assigneeId);
			expect(unrelated?.status).toBe("new");
			expect(unrelated?.ownerUserId).toBeUndefined();
		});
	});

	test("restores dismissed items with a confirmable restore proposal", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const dueAt = now + 2 * 24 * 60 * 60 * 1_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const itemId = await seedItem(t, {
			householdId,
			title: "Dismissed form",
			now,
			status: "dismissed",
			type: "form",
			dueAt,
		});

		const dismissed = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				status: "dismissed",
				query: "Dismissed",
			});
		expect(dismissed.items.map((item) => item._id)).toEqual([itemId]);

		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createRestoreItemsProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-restore",
				toolCallId: "tool-restore",
				itemIds: [itemId],
				status: "active",
			});
		const confirmed = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: proposal.proposalId,
			});

		expect(confirmed).toEqual({ status: "applied", resultItemIds: [itemId] });
		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item).toMatchObject({
				status: "active",
				visiblePrimaryDateAt: dueAt,
			});
		});
	});

	test("public confirm ignores editedPayload for restore proposal targets", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const dueAt = now + 2 * 24 * 60 * 60 * 1_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const itemId = await seedItem(t, {
			householdId,
			title: "Restore this",
			now,
			status: "dismissed",
			dueAt,
		});
		const unrelatedItemId = await seedItem(t, {
			householdId,
			title: "Leave dismissed",
			now,
			status: "dismissed",
			dueAt,
		});

		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createRestoreItemsProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-restore-edited-payload",
				toolCallId: "tool-restore-edited-payload",
				itemIds: [itemId],
				status: "active",
			});
		const confirmed = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: proposal.proposalId,
				editedPayload: {
					itemIds: [unrelatedItemId],
					status: "new",
					preview: [{ itemId: unrelatedItemId, title: "Leave dismissed" }],
				},
			});

		expect(confirmed).toEqual({ status: "applied", resultItemIds: [itemId] });
		await t.run(async (ctx) => {
			const restored = await ctx.db.get(itemId);
			const unrelated = await ctx.db.get(unrelatedItemId);
			expect(restored).toMatchObject({
				status: "active",
				visiblePrimaryDateAt: dueAt,
			});
			expect(unrelated?.status).toBe("dismissed");
			expect(unrelated?.visiblePrimaryDateAt).toBeUndefined();
		});
	});

	test("rejects pending proposals through the chat-side tool without mutating the item", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const itemId = await seedItem(t, {
			householdId,
			title: "Do not change",
			now,
		});
		const proposal = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createSetStatusProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-chat-reject",
				toolCallId: "tool-chat-reject",
				itemId,
				status: "done",
			});
		const proposalId = requireProposalId(proposal);

		const rejected = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.rejectPendingProposalFromTool, {
				componentThreadId,
				proposalId,
			});

		expect(rejected).toEqual({ status: "rejected" });
		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			const storedProposal = await ctx.db.get(proposalId);
			expect(item?.status).toBe("new");
			expect(storedProposal?.status).toBe("rejected");
		});
	});

	test("revises only selected drafts in a multi-item create proposal", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		await seedHouseholdMember(t, {
			householdId,
			now,
			name: "Jordan Lee",
		});
		const { componentThreadId } = await createAssistantThread(t, userId);
		const original = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createCreateItemsProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-multi-create",
				toolCallId: "tool-multi-create",
				text: "Add two chores",
				drafts: [
					{
						actionability: "action",
						type: "task",
						title: "Buy eggs",
						summary: null,
						location: null,
						ownerUserId: null,
						dueAt: null,
						startAt: null,
						endAt: null,
						allDay: null,
						confidenceScore: null,
						requiresReview: false,
						ambiguousTimingText: null,
						evidenceText: null,
					},
					{
						actionability: "action",
						type: "task",
						title: "Take out recycling",
						summary: null,
						location: null,
						ownerUserId: null,
						dueAt: null,
						startAt: null,
						endAt: null,
						allDay: null,
						confidenceScore: null,
						requiresReview: false,
						ambiguousTimingText: null,
						evidenceText: null,
					},
				],
			});

		const revised = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.revisePendingProposalFromTool, {
				componentThreadId,
				componentMessageId: "msg-revise-second",
				toolCallId: "tool-revise-second",
				proposalId: original.proposalId,
				ownerUserId: userId,
				draftIndexes: [1],
			});
		const pending = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listPendingProposalsForTool, {
				componentThreadId,
			});

		expect(revised.proposalId).not.toBe(original.proposalId);
		expect(pending).toMatchObject([
			{
				proposalId: revised.proposalId,
				drafts: [
					{ draftIndex: 0, title: "Buy eggs", ownerUserId: null },
					{ draftIndex: 1, title: "Take out recycling", ownerUserId: userId },
				],
			},
		]);
	});
});

describe("assistant review queue tool", () => {
	test("returns only pending-review candidates, never confirmed items", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);

		await seedCandidate(t, {
			householdId,
			title: "Permission slip",
			now,
			status: "pendingReview",
		});
		await seedCandidate(t, {
			householdId,
			title: "Field trip form",
			now: now + 1,
			status: "pendingReview",
		});
		await seedCandidate(t, {
			householdId,
			title: "Already dismissed",
			now: now + 2,
			status: "dismissed",
		});
		// A confirmed item must never leak into the review queue.
		await seedItem(t, { householdId, title: "Confirmed task", now });

		const reviewQueue = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listReviewQueueForTool, {
				componentThreadId,
			});

		const titles = reviewQueue.map((candidate) => candidate.title).sort();
		expect(titles).toEqual(["Field trip form", "Permission slip"]);
		expect(reviewQueue.every((candidate) => candidate.requiresReview)).toBe(
			true,
		);
	});

	test("scopes the review queue to the thread household", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const owner = await seedHousehold(t, now, { name: "Owner Home" });
		const other = await seedHousehold(t, now + 1, { name: "Other Home" });
		const { componentThreadId } = await createAssistantThread(t, owner.userId);

		await seedCandidate(t, {
			householdId: owner.householdId,
			title: "Mine to review",
			now,
		});
		await seedCandidate(t, {
			householdId: other.householdId,
			title: "Not mine",
			now,
		});

		const reviewQueue = await t
			.withIdentity(asUserIdentity(owner.userId))
			.query(internal.assistant.listReviewQueueForTool, {
				componentThreadId,
			});

		expect(reviewQueue.map((candidate) => candidate.title)).toEqual([
			"Mine to review",
		]);
	});
});

describe("assistant chat metering", () => {
	test("locks duplicate request ids while a turn is in progress", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { threadId } = await createAssistantThread(t, userId);

		const first = await t.mutation(internal.assistant.startAssistantTurn, {
			threadId,
			userId,
			householdId,
			requestId: "chat-req-lock",
			nowTs: now,
		});
		const duplicate = await t.mutation(internal.assistant.startAssistantTurn, {
			threadId,
			userId,
			householdId,
			requestId: "chat-req-lock",
			nowTs: now + 1,
		});

		expect(first).toEqual({ status: "started" });
		expect(duplicate).toEqual({ status: "in_progress" });

		await t.mutation(internal.assistant.recordCompletedTurn, {
			threadId,
			userId,
			householdId,
			requestId: "chat-req-lock",
			text: "Already done.",
			messageId: "assistant-message-id",
		});
		const replay = await t.mutation(internal.assistant.startAssistantTurn, {
			threadId,
			userId,
			householdId,
			requestId: "chat-req-lock",
			nowTs: now + 2,
		});

		expect(replay).toEqual({
			status: "completed",
			text: "Already done.",
			messageId: "assistant-message-id",
		});

		await t.mutation(internal.assistant.startAssistantTurn, {
			threadId,
			userId,
			householdId,
			requestId: "chat-req-retry",
			nowTs: now,
		});
		await t.mutation(internal.assistant.recordFailedTurn, {
			threadId,
			requestId: "chat-req-retry",
			code: "provider_failed",
		});
		const retry = await t.mutation(internal.assistant.startAssistantTurn, {
			threadId,
			userId,
			householdId,
			requestId: "chat-req-retry",
			nowTs: now + 3,
		});

		expect(retry).toEqual({ status: "started" });
	});

	test("streams assistant turns and counts the reserved chat unit", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { threadId } = await createAssistantThread(t, userId);
		const fetchMock = vi.fn(async () =>
			openRouterStreamResponse({ text: "Here is the answer." }),
		);
		vi.stubGlobal("fetch", fetchMock);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.assistant.sendMessage, {
				threadId,
				text: "Hello Sol",
				requestId: "chat-req-streamed",
			});

		expect(result).toMatchObject({
			status: "ok",
			message: { text: "Here is the answer." },
			pendingProposals: [],
		});
		expect(fetchMock).toHaveBeenCalledTimes(1);
		await t.run(async (ctx) => {
			const countedReservations = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId).eq("status", "counted"),
				)
				.take(10);
			expect(countedReservations).toHaveLength(1);
			expect(countedReservations[0]?.opKey).toBe(
				`chatTurn:${threadId}:chat-req-streamed`,
			);

			const turns = await ctx.db
				.query("assistantTurns")
				.withIndex("by_threadId_and_requestId", (q) =>
					q.eq("threadId", threadId).eq("requestId", "chat-req-streamed"),
				)
				.take(10);
			expect(turns).toHaveLength(1);
			expect(turns[0]).toMatchObject({
				text: "Here is the answer.",
				householdId,
				userId,
			});

			const events = await ctx.db
				.query("aiUsageEvents")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(10);
			expect(events.some((event) => event.kind === "chatTurn")).toBe(true);
		});
	});

	test("treats empty provider output as a failed turn", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { threadId } = await createAssistantThread(t, userId);
		const fetchMock = vi.fn(async () => openRouterStreamResponse({ text: "" }));
		vi.stubGlobal("fetch", fetchMock);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.assistant.sendMessage, {
				threadId,
				text: "Anything I need to approve?",
				requestId: "chat-req-empty-output",
			});

		expect(result).toEqual({ status: "error", code: "provider_failed" });
		expect(fetchMock).toHaveBeenCalledTimes(1);
		await t.run(async (ctx) => {
			const releasedReservations = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId).eq("status", "released"),
				)
				.take(10);
			expect(releasedReservations).toHaveLength(1);
			expect(releasedReservations[0]?.opKey).toBe(
				`chatTurn:${threadId}:chat-req-empty-output`,
			);

			const turns = await ctx.db
				.query("assistantTurns")
				.withIndex("by_threadId_and_requestId", (q) =>
					q.eq("threadId", threadId).eq("requestId", "chat-req-empty-output"),
				)
				.take(10);
			expect(turns).toHaveLength(1);
			expect(turns[0]).toMatchObject({
				status: "failed",
				failureCode: "provider_failed",
			});
		});
	});

	test("treats proposal claims without a new proposal as a failed turn", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { threadId } = await createAssistantThread(t, userId);
		const fetchMock = vi.fn(async () =>
			openRouterStreamResponse({
				text: "I've created a proposal to add the doctor receipt claim.",
			}),
		);
		vi.stubGlobal("fetch", fetchMock);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.assistant.sendMessage, {
				threadId,
				text: "Add doctor receipt claim next Monday.",
				requestId: "chat-req-ungrounded-proposal",
			});

		expect(result).toEqual({ status: "error", code: "provider_failed" });
		expect(fetchMock).toHaveBeenCalledTimes(1);
		await t.run(async (ctx) => {
			const releasedReservations = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId).eq("status", "released"),
				)
				.take(10);
			expect(releasedReservations).toHaveLength(1);
			expect(releasedReservations[0]?.opKey).toBe(
				`chatTurn:${threadId}:chat-req-ungrounded-proposal`,
			);

			const turns = await ctx.db
				.query("assistantTurns")
				.withIndex("by_threadId_and_requestId", (q) =>
					q
						.eq("threadId", threadId)
						.eq("requestId", "chat-req-ungrounded-proposal"),
				)
				.take(10);
			expect(turns).toHaveLength(1);
			expect(turns[0]).toMatchObject({
				status: "failed",
				failureCode: "provider_failed",
			});
		});
	});

	test("creates assignment proposals by name for lowercase assignee names", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const jordanUserId = await seedHouseholdMember(t, {
			householdId,
			now,
			name: "Jordan",
		});
		const itemId = await seedItem(t, {
			householdId,
			now,
			title: "Tennis lesson",
			ownerUserId: userId,
		});
		const { threadId, componentThreadId } = await createAssistantThread(
			t,
			userId,
		);

		const result: {
			status: string;
			proposalId?: Id<"assistantProposals">;
		} = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createAssignProposalByNameFromTool, {
				componentThreadId,
				componentMessageId: "test-message-id",
				toolCallId: "tool-lowercase-assignment",
				itemQuery: "tennis lesson",
				ownerName: "jordan",
			});

		expect(result).toMatchObject({
			status: "proposal",
		});

		await t.run(async (ctx) => {
			const proposals = await ctx.db
				.query("assistantProposals")
				.withIndex("by_threadId", (q) => q.eq("threadId", threadId))
				.collect();
			expect(proposals).toHaveLength(1);
			expect(proposals[0]).toMatchObject({
				kind: "assign",
				targetItemId: itemId,
				payload: { itemId, ownerUserId: jordanUserId },
			});
		});
	});

	test("creates assignment proposals by name for items outside the initial household slice", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const jordanUserId = await seedHouseholdMember(t, {
			householdId,
			now,
			name: "Jordan",
		});
		await t.run(async (ctx) => {
			for (let index = 0; index < 205; index += 1) {
				await ctx.db.insert("items", {
					householdId,
					ownerUserId: userId,
					status: "new",
					actionability: "action",
					type: "task",
					origin: "ai",
					changeState: "none",
					needsReview: false,
					title: `Filler task ${index}`,
					createdAt: now + index,
					updatedAt: now + index,
				});
			}
		});
		const itemId = await seedItem(t, {
			householdId,
			now: now + 300,
			title: "Target piano registration",
			ownerUserId: userId,
		});
		const { threadId, componentThreadId } = await createAssistantThread(
			t,
			userId,
		);

		const result: {
			status: string;
			proposalId?: Id<"assistantProposals">;
		} = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(internal.assistant.createAssignProposalByNameFromTool, {
				componentThreadId,
				componentMessageId: "test-message-id",
				toolCallId: "tool-search-assignment",
				itemQuery: "target piano registration",
				ownerName: "jordan",
			});

		expect(result).toMatchObject({
			status: "proposal",
		});

		await t.run(async (ctx) => {
			const proposals = await ctx.db
				.query("assistantProposals")
				.withIndex("by_threadId", (q) => q.eq("threadId", threadId))
				.collect();
			expect(proposals).toHaveLength(1);
			expect(proposals[0]).toMatchObject({
				kind: "assign",
				targetItemId: itemId,
				payload: { itemId, ownerUserId: jordanUserId },
			});
		});
	});

	test("releases the reserved chat unit when the streaming provider fails", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { threadId } = await createAssistantThread(t, userId);
		const fetchMock = vi.fn(async () => openRouterErrorResponse());
		vi.stubGlobal("fetch", fetchMock);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.assistant.sendMessage, {
				threadId,
				text: "What is due this week?",
				requestId: "chat-req-provider-failed",
			});

		expect(result).toEqual({ status: "error", code: "provider_failed" });
		expect(fetchMock).toHaveBeenCalledTimes(1);
		await t.run(async (ctx) => {
			const releasedReservations = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId).eq("status", "released"),
				)
				.take(10);
			expect(releasedReservations).toHaveLength(1);
			expect(releasedReservations[0]?.opKey).toBe(
				`chatTurn:${threadId}:chat-req-provider-failed`,
			);

			const turns = await ctx.db
				.query("assistantTurns")
				.withIndex("by_threadId_and_requestId", (q) =>
					q
						.eq("threadId", threadId)
						.eq("requestId", "chat-req-provider-failed"),
				)
				.take(10);
			expect(turns).toHaveLength(1);
			expect(turns[0]).toMatchObject({
				status: "failed",
				failureCode: "provider_failed",
			});
		});
	});

	test("returns capped before invoking the provider", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now, {
			aiUsageCap: 0,
		});
		const { threadId } = await createAssistantThread(t, userId);
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.assistant.sendMessage, {
				threadId,
				text: "What is due this week?",
				requestId: "chat-req-capped",
			});

		expect(result).toMatchObject({
			status: "capped",
			meter: {
				cap: 0,
				completedUnits: 0,
				reservedUnits: 0,
				remainingUnits: 0,
			},
			pendingProposals: [],
		});
		expect(fetchMock).not.toHaveBeenCalled();
		await t.run(async (ctx) => {
			const reservations = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId),
				)
				.take(10);
			expect(reservations).toHaveLength(0);
		});
	});
});

const seedDatedItem = async (
	t: ReturnType<typeof createTest>,
	args: {
		householdId: Id<"households">;
		now: number;
		title: string;
		dueAt?: number;
		ownerUserId?: Id<"users">;
		status?: "new" | "active" | "done" | "dismissed";
		actionability?: "action" | "fyi";
	},
) =>
	t.run(async (ctx) =>
		ctx.db.insert("items", {
			householdId: args.householdId,
			ownerUserId: args.ownerUserId,
			status: args.status ?? "new",
			actionability: args.actionability ?? "action",
			type: "task",
			origin: "ai",
			changeState: "none",
			needsReview: false,
			title: args.title,
			dueAt: args.dueAt,
			primaryDateAt: args.dueAt,
			visiblePrimaryDateAt: args.dueAt,
			createdAt: args.now,
			updatedAt: args.now,
		}),
	);

describe("assistant listItems tool", () => {
	const DAY = 24 * 60 * 60 * 1_000;

	test("filters overdue open action items server-side for the overdue chip prompt", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);

		await seedDatedItem(t, {
			householdId,
			now,
			title: "Pay school fees",
			dueAt: now - DAY,
		});
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Submit permission slip",
			dueAt: now - 2 * DAY,
			status: "active",
		});
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Due tomorrow",
			dueAt: now + DAY,
		});
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Completed old task",
			dueAt: now - DAY,
			status: "done",
		});
		await seedDatedItem(t, {
			householdId,
			now,
			title: "FYI old note",
			dueAt: now - DAY,
			actionability: "fyi",
		});

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				due: "overdue",
			});
		const items = result.items;

		expect(items.map((item) => item.title).sort()).toEqual([
			"Pay school fees",
			"Submit permission slip",
		]);
		expect(items.every((item) => item.isOverdue)).toBe(true);
		expect(result.truncated).toBe(false);
		expect(result.canBulkAct).toBe(true);
	});

	test("applies owner and overdue filters before limiting results", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-12T02:00:00+08:00");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);
		const jordanUserId = await seedHouseholdMember(t, {
			householdId,
			now,
			name: "Jordan",
		});
		const { componentThreadId } = await createAssistantThread(t, userId);
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Mine but older",
			dueAt: now - 3 * DAY,
			ownerUserId: userId,
		});
		await seedDatedItem(t, {
			householdId,
			now: now + 1,
			title: "Jordan and more recent",
			dueAt: now - DAY,
			ownerUserId: jordanUserId,
		});

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				due: "overdue",
				assignee: "me",
				limit: 1,
			});

		expect(result.items.map((item) => item.title)).toEqual(["Mine but older"]);
		expect(result.returnedCount).toBe(1);
	});

	test("labels current-user ownership on single-item reads", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-12T02:00:00+08:00");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const itemId = await seedItem(t, {
			householdId,
			title: "Pay school fees",
			now,
			ownerUserId: userId,
		});

		const item = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.getItemForTool, {
				componentThreadId,
				itemId,
			});

		expect(item).toMatchObject({
			_id: itemId,
			title: "Pay school fees",
			ownerName: "Household member",
			ownerIsCurrentUser: true,
		});
	});

	test("filters next-few-days due items server-side for due-soon prompts", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);

		await seedDatedItem(t, {
			householdId,
			now,
			title: "Due tomorrow",
			dueAt: now + DAY,
		});
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Due in three days",
			dueAt: now + 3 * DAY,
		});
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Already overdue",
			dueAt: now - DAY,
		});

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				due: "next_few_days",
			});
		const items = result.items;

		expect(items.map((item) => item.title)).toEqual(["Due tomorrow"]);
		expect(items[0]?.isDueSoon).toBe(true);
		expect(items[0]?.isOverdue).toBe(false);
		expect(items[0]?.timingText).toBe("Due Thursday, June 4, 2026 at 8:00 AM");
		expect(result.truncated).toBe(false);
	});

	test("includes concrete timing and item details for single-item upcoming answers", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);

		await seedItem(t, {
			householdId,
			now,
			title: "Pay school fees",
			dueAt: now + DAY,
			type: "payment",
			summary: "Term 3 fees for school",
			location: "Parent portal",
		});

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				due: "next_few_days",
				query: "Pay school fees",
			});
		const item = result.items[0];

		expect(result.returnedCount).toBe(1);
		expect(item).toMatchObject({
			title: "Pay school fees",
			type: "payment",
			summary: "Term 3 fees for school",
			location: "Parent portal",
			timingText: "Due Thursday, June 4, 2026 at 8:00 AM",
			isDueSoon: true,
		});
	});

	test("formats all-day item timing without a clock time", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);

		await seedItem(t, {
			householdId,
			now,
			title: "Pay school fees",
			dueAt: Date.parse("2026-06-04T12:00:00+08:00"),
			allDay: true,
		});

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				query: "Pay school fees",
			});

		expect(result.items[0]?.timingText).toBe("Due Thursday, June 4, 2026");
	});

	test("searches non-title item text fields in the bounded query source", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const itemId = await seedItem(t, {
			householdId,
			title: "Field trip",
			summary: "Bring the permission slip by Friday",
			now,
		});
		await seedItem(t, {
			householdId,
			title: "Lunch order",
			summary: "Choose sandwich option",
			now,
		});

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				query: "permission slip",
			});

		expect(result.items.map((item) => item._id)).toEqual([itemId]);
		expect(result.truncated).toBe(false);
	});

	test("filters unassigned open action items, including undated ones the chip counts", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);

		// Undated, unowned action items. These are the items the old date-index
		// path buried (visiblePrimaryDateAt undefined) and the agent missed.
		await seedItem(t, { householdId, title: "Buy eggs", now });
		await seedItem(t, { householdId, title: "Take out recycling", now });
		// Owned item: excluded from unassigned, included in "me".
		await seedItem(t, {
			householdId,
			title: "Pay school fees",
			now,
			ownerUserId: userId,
		});
		// Done item is not open → excluded even though unowned.
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Old chore",
			status: "done",
		});
		// FYI item is not actionable → excluded even though unowned.
		await seedDatedItem(t, {
			householdId,
			now,
			title: "School newsletter",
			actionability: "fyi",
		});

		const unassignedResult = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				assignee: "unassigned",
			});
		const unassigned = unassignedResult.items;
		expect(unassigned.map((item) => item.title).sort()).toEqual([
			"Buy eggs",
			"Take out recycling",
		]);

		// The count the agent reads matches the count the chip surfaces.
		const { chips } = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.assistant.suggestChips, { householdId });
		const unassignedChip = chips.find((chip) => chip.intent === "unassigned");
		expect(unassignedChip?.label).toBe("What's unassigned?");

		const mineResult = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				assignee: "me",
			});
		const mine = mineResult.items;
		expect(mine.map((item) => item.title)).toEqual(["Pay school fees"]);
	});

	test("refreshes assigned-item counts after an item is dismissed outside chat", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);
		const itemIds = await Promise.all(
			Array.from({ length: 7 }, (_, index) =>
				seedItem(t, {
					householdId,
					title: `Assigned task ${index + 1}`,
					now: now + index,
					ownerUserId: userId,
				}),
			),
		);

		const beforeDismiss = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				assignee: "me",
			});
		expect(beforeDismiss.returnedCount).toBe(7);

		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.dismiss, {
			itemId: itemIds[0],
		});

		const afterDismiss = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listItemsForTool, {
				componentThreadId,
				assignee: "me",
			});
		expect(afterDismiss.returnedCount).toBe(6);
		expect(afterDismiss.items.map((item) => item._id)).not.toContain(
			itemIds[0],
		);
	});

	test("summarizes assignment counts and members with nothing assigned", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const emptyMemberId = await seedHouseholdMember(t, {
			householdId,
			now,
			name: "Empty Member",
		});
		const { componentThreadId } = await createAssistantThread(t, userId);

		await seedItem(t, {
			householdId,
			title: "Assigned to me",
			now,
			ownerUserId: userId,
		});
		await seedItem(t, { householdId, title: "Unassigned action", now });
		await seedItem(t, {
			householdId,
			title: "FYI note",
			now,
			actionability: "fyi",
		});

		const summary = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.listAssignmentSummaryForTool, {
				componentThreadId,
			});

		expect(summary.unassignedOpenActionItemCount).toBe(1);
		expect(summary.truncated).toBe(false);
		expect(summary.members).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					userId,
					isCurrentUser: true,
					openActionItemCount: 1,
				}),
				expect.objectContaining({
					userId: emptyMemberId,
					isCurrentUser: false,
					openActionItemCount: 0,
				}),
			]),
		);
		expect(
			summary.membersWithNothingAssigned.map((member) => member.userId),
		).toContain(emptyMemberId);
	});

	test("resolves direct-user relative timing for assistant date filters", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-04T00:00:00Z");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);

		const timing = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.resolveItemTimingForTool, {
				componentThreadId,
				text: "next Monday by 7pm",
				mode: "due",
				itemType: "task",
			});

		expect(timing.requiresReviewOverride).toBeUndefined();
		expect(timing.dueAt).toBe(Date.parse("2026-06-08T19:00:00+08:00"));
		expect(timing.allDay).toBe(false);
	});

	test("resolves range phrases like next week into date filter bounds", async () => {
		const t = createTest();
		// Thursday, 2026-06-04 08:00 in the household timezone (Asia/Singapore).
		const now = Date.parse("2026-06-04T00:00:00Z");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId } = await seedHousehold(t, now);
		const { componentThreadId } = await createAssistantThread(t, userId);

		const timing = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.resolveItemTimingForTool, {
				componentThreadId,
				text: "next week",
			});

		// No single timestamp — but a concrete range plus a real time anchor, so
		// the model never invents dateFrom/dateTo epoch values.
		expect(timing.dueAt).toBeUndefined();
		expect(timing.requiresReviewOverride).toBe(true);
		expect(timing.now).toBe(now);
		expect(timing.timezone).toBe("Asia/Singapore");
		expect(timing.rangeStartAt).toBe(Date.parse("2026-06-08T00:00:00+08:00"));
		expect(timing.rangeEndAt).toBe(Date.parse("2026-06-14T23:59:59.999+08:00"));

		const monthTiming = await t
			.withIdentity(asUserIdentity(userId))
			.query(internal.assistant.resolveItemTimingForTool, {
				componentThreadId,
				text: "next month",
			});

		expect(monthTiming.rangeStartAt).toBe(
			Date.parse("2026-07-01T00:00:00+08:00"),
		);
		expect(monthTiming.rangeEndAt).toBe(
			Date.parse("2026-07-31T23:59:59.999+08:00"),
		);
	});
});

describe("assistant suggestChips", () => {
	const DAY = 24 * 60 * 60 * 1_000;

	test("returns fallback chips for an empty household", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);

		const { chips } = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.assistant.suggestChips, { householdId });

		expect(chips.length).toBeGreaterThan(0);
		const labels = chips.map((chip) => chip.label);
		expect(labels).toContain("What's due this week?");
		// Both modes are represented so the empty state teaches asking and doing.
		expect(chips.some((chip) => chip.tone === "write")).toBe(true);
	});

	test("derives data-aware chips from open items", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		vi.useFakeTimers();
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);

		// Overdue + assigned to me.
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Pay school fees",
			dueAt: now - DAY,
			ownerUserId: userId,
		});
		// Due soon + assigned to me.
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Pay School Fees",
			dueAt: now + DAY,
			ownerUserId: userId,
		});
		// Unassigned action item (single → assign-one chip with title).
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Buy uniform",
		});
		// Done items are ignored.
		await seedDatedItem(t, {
			householdId,
			now,
			title: "Old task",
			dueAt: now - 2 * DAY,
			status: "done",
		});

		const { chips } = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.assistant.suggestChips, { householdId });

		const overdue = chips.find((chip) => chip.intent === "overdue");
		expect(overdue).toMatchObject({
			label: "1 thing is overdue",
			tone: "read",
		});

		const dueSoon = chips.find((chip) => chip.intent === "dueSoon");
		expect(dueSoon).toMatchObject({
			label: 'Is "Pay School Fees" coming up?',
			tone: "read",
		});

		const assignOne = chips.find(
			(chip) => chip.intent === "unassigned" && chip.tone === "write",
		);
		expect(assignOne).toMatchObject({
			label: 'Assign "Buy uniform" to me',
		});

		expect(chips.some((chip) => chip.intent === "assignedToMe")).toBe(true);
		// The completed item must not surface as overdue noise.
		expect(overdue?.label).toBe("1 thing is overdue");
	});

	test("rejects callers who are not household members", async () => {
		const t = createTest();
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { householdId } = await seedHousehold(t, now);
		const outsiderId = await t.run(async (ctx) =>
			ctx.db.insert("users", {
				name: "Outsider",
				tokenIdentifier: `test|outsider-${now}`,
				createdAt: now,
				updatedAt: now,
			}),
		);

		await expect(
			t
				.withIdentity(asUserIdentity(outsiderId))
				.query(api.assistant.suggestChips, { householdId }),
		).rejects.toThrow();
	});
});
