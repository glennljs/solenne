import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const DAY_MS = 86_400_000;

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

const seedHousehold = async (t: ReturnType<typeof convexTest>, now: number) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Badge Owner",
			tokenIdentifier: `test|badge-owner-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Home",
			timezone: "UTC",
			createdBy: userId,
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
		const sourceId = await ctx.db.insert("sources", {
			householdId,
			kind: "manual",
			status: "active",
			createdAt: now,
			updatedAt: now,
		});
		const messageId = await ctx.db.insert("messages", {
			householdId,
			sourceId,
			status: "needsReview",
			contentTruncated: false,
			hasAttachments: false,
			attachmentCount: 0,
			receivedAt: now,
		});
		const runId = await ctx.db.insert("messageExtractionRuns", {
			messageId,
			householdId,
			sourceId,
			provider: "test",
			model: "test-model",
			promptVersion: "v1",
			inputHash: "hash",
			status: "completed",
			startedAt: now,
			finishedAt: now,
			candidateCount: 1,
		});
		return { userId, householdId, sourceId, messageId, runId };
	});

const seedCandidate = async (
	t: ReturnType<typeof convexTest>,
	seeded: Awaited<ReturnType<typeof seedHousehold>>,
	now: number,
	status: "pendingReview" | "promoted" | "dismissed" = "pendingReview",
) =>
	t.run(async (ctx) => {
		await ctx.db.insert("extractionCandidates", {
			householdId: seeded.householdId,
			sourceId: seeded.sourceId,
			messageId: seeded.messageId,
			runId: seeded.runId,
			status,
			actionability: "action",
			itemType: "form",
			title: `${status} candidate`,
			requiresReview: status === "pendingReview",
			sourceFingerprint: `${status}-${now}`,
			createdAt: now,
			updatedAt: now,
		});
	});

const seedItem = async (
	t: ReturnType<typeof convexTest>,
	householdId: Id<"households">,
	now: number,
	patch: Partial<{
		status: "new" | "active" | "waiting" | "done" | "dismissed";
		actionability: "action" | "fyi";
		dueAt: number;
		startAt: number;
		allDay: boolean;
		completedAt: number;
		title: string;
	}>,
) =>
	t.run(async (ctx) => {
		await ctx.db.insert("items", {
			householdId,
			status: patch.status ?? "new",
			actionability: patch.actionability,
			type: "task",
			origin: "ai",
			changeState: "none",
			needsReview: false,
			title: patch.title ?? "Badge item",
			dueAt: patch.dueAt,
			startAt: patch.startAt,
			allDay: patch.allDay,
			completedAt: patch.completedAt,
			createdAt: now,
			updatedAt: now,
		});
	});

describe("inbox actionable badge count", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	test("counts pending review candidates", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 11, 12);
		vi.setSystemTime(now);
		const seeded = await seedHousehold(t, now);
		await seedCandidate(t, seeded, now);
		await seedCandidate(t, seeded, now, "promoted");

		const result = await t
			.withIdentity(asUserIdentity(seeded.userId))
			.query(api.inbox.getActionableBadgeCount, {
				householdId: seeded.householdId,
			});

		expect(result).toEqual({
			count: 1,
			candidateCount: 1,
			overdueCount: 0,
			needsActionCount: 0,
		});
	});

	test("counts overdue and needs-action items while excluding passive inbox rows", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 11, 12);
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);

		await seedItem(t, householdId, now, {
			title: "Overdue",
			dueAt: now - DAY_MS,
		});
		await seedItem(t, householdId, now, {
			title: "Due soon",
			status: "active",
			dueAt: now + DAY_MS,
		});
		await seedItem(t, householdId, now, {
			title: "Undated legacy action",
		});
		await seedItem(t, householdId, now, {
			title: "Waiting",
			status: "waiting",
			dueAt: now - DAY_MS,
		});
		await seedItem(t, householdId, now, {
			title: "Done",
			status: "done",
			dueAt: now - DAY_MS,
			completedAt: now,
		});
		await seedItem(t, householdId, now, {
			title: "Dismissed",
			status: "dismissed",
			dueAt: now - DAY_MS,
		});
		await seedItem(t, householdId, now, {
			title: "FYI",
			actionability: "fyi",
			dueAt: now - DAY_MS,
		});
		await seedItem(t, householdId, now, {
			title: "Upcoming event",
			startAt: now + DAY_MS,
		});
		await seedItem(t, householdId, now, {
			title: "Far future",
			dueAt: now + 10 * DAY_MS,
		});

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.inbox.getActionableBadgeCount, { householdId });

		expect(result).toEqual({
			count: 3,
			candidateCount: 0,
			overdueCount: 1,
			needsActionCount: 2,
		});
	});

	test("rejects users outside the household", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 11, 12);
		vi.setSystemTime(now);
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
				.query(api.inbox.getActionableBadgeCount, { householdId }),
		).rejects.toThrow("Not a member of this household");
	});

	test("falls back to UTC when a household has an invalid timezone", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 11, 12);
		vi.setSystemTime(now);
		const { userId, householdId } = await seedHousehold(t, now);
		await t.run(async (ctx) => {
			await ctx.db.patch(householdId, { timezone: "Invalid/Timezone" });
		});
		await seedItem(t, householdId, now, {
			title: "Due soon",
			dueAt: now + DAY_MS,
		});

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.inbox.getActionableBadgeCount, { householdId });

		expect(result.count).toBe(1);
		expect(result.needsActionCount).toBe(1);
	});
});
