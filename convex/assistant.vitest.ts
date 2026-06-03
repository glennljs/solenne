import { register as registerAgentComponent } from "@convex-dev/agent/test";
import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

function createTest() {
	const t = convexTest(schema, modules);
	registerAgentComponent(t);
	return t;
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
	},
) {
	return await t.run(async (ctx) =>
		ctx.db.insert("items", {
			householdId: args.householdId,
			ownerUserId: args.ownerUserId,
			status: "new",
			actionability: "action",
			type: "task",
			origin: "ai",
			changeState: "none",
			needsReview: false,
			title: args.title,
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

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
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

		vi.setSystemTime(now + 25 * 60 * 60 * 1_000);
		const expiredCount = await t.mutation(
			internal.assistant.expirePendingProposals,
			{},
		);
		const confirmed = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.assistant.confirmProposal, {
				proposalId: proposal.proposalId,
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
