/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const DAY_MS = 24 * 60 * 60 * 1_000;
const STALE_RUN_MS = 10 * 60 * 1_000;

type TestHarness = ReturnType<typeof convexTest>;
type MessageStatus =
	| "received"
	| "processed"
	| "needsReview"
	| "archived"
	| "capped"
	| "withheld"
	| "error";

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

async function seedFixture(
	t: TestHarness,
	now: number,
	status: MessageStatus = "processed",
) {
	return await t.run(async (ctx) => {
		const ownerUserId = await ctx.db.insert("users", {
			name: "Owner",
			tokenIdentifier: `test|reprocess-owner-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const memberUserId = await ctx.db.insert("users", {
			name: "Member",
			tokenIdentifier: `test|reprocess-member-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const outsiderUserId = await ctx.db.insert("users", {
			name: "Outsider",
			tokenIdentifier: `test|reprocess-outsider-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Reprocess household",
			timezone: "Asia/Singapore",
			createdBy: ownerUserId,
			createdAt: now,
			updatedAt: now,
		});
		await ctx.db.insert("householdMembers", {
			householdId,
			userId: ownerUserId,
			role: "owner",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});
		await ctx.db.insert("householdMembers", {
			householdId,
			userId: memberUserId,
			role: "member",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});
		const sourceId = await ctx.db.insert("sources", {
			householdId,
			kind: "forwardingEmail",
			status: "active",
			createdAt: now,
			updatedAt: now,
		});
		const messageId = await ctx.db.insert("messages", {
			householdId,
			sourceId,
			status,
			subject: "School update",
			normalizedText: "The permission slip is due on Friday.",
			contentTruncated: false,
			hasAttachments: false,
			attachmentCount: 0,
			receivedAt: now,
		});

		return {
			ownerUserId,
			memberUserId,
			outsiderUserId,
			householdId,
			sourceId,
			messageId,
		};
	});
}

function beginArgs(args: {
	messageId: Id<"messages">;
	requestId: string;
	startedAt: number;
	guidance?: string;
	guidanceHash?: string;
}) {
	return {
		messageId: args.messageId,
		requestId: args.requestId,
		guidance: args.guidance,
		guidanceHash: args.guidanceHash,
		provider: "test-provider",
		model: "test-model",
		promptVersion: "email-extraction-manual-focus-v1",
		inputHash: `input-${args.requestId}`,
		startedAt: args.startedAt,
	};
}

function candidate(args: {
	title: string;
	sourceFingerprint: string;
	requiresReview?: boolean;
}) {
	return {
		actionability: "action" as const,
		itemType: "task" as const,
		title: args.title,
		requiresReview: args.requiresReview ?? true,
		sourceFingerprint: args.sourceFingerprint,
	};
}

describe("manual email reprocessing", () => {
	test("allows a household member and rejects an outsider", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 8);
		const fixture = await seedFixture(t, now);

		const started = await t
			.withIdentity(asUserIdentity(fixture.memberUserId))
			.mutation(
				internal.ingestion.beginManualReprocessRun,
				beginArgs({
					messageId: fixture.messageId,
					requestId: "member-request",
					startedAt: now + 1_000,
				}),
			);
		expect(started.status).toBe("started");

		await expect(
			t.withIdentity(asUserIdentity(fixture.outsiderUserId)).mutation(
				internal.ingestion.beginManualReprocessRun,
				beginArgs({
					messageId: fixture.messageId,
					requestId: "outsider-request",
					startedAt: now + 2_000,
				}),
			),
		).rejects.toThrow("Not a member of this household");
	});

	test("allows terminal review states and blocks ineligible states", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 9);
		const eligibleStatuses = ["processed", "error", "needsReview"] as const;
		const blockedStatuses = ["archived", "withheld", "received"] as const;

		for (const [index, status] of eligibleStatuses.entries()) {
			const fixture = await seedFixture(t, now + index, status);
			const result = await t
				.withIdentity(asUserIdentity(fixture.memberUserId))
				.mutation(
					internal.ingestion.beginManualReprocessRun,
					beginArgs({
						messageId: fixture.messageId,
						requestId: `eligible-${status}`,
						startedAt: now + 10_000 + index,
					}),
				);
			expect(result.status).toBe("started");
		}

		for (const [index, status] of blockedStatuses.entries()) {
			const fixture = await seedFixture(t, now + 100 + index, status);
			const result = await t
				.withIdentity(asUserIdentity(fixture.memberUserId))
				.mutation(
					internal.ingestion.beginManualReprocessRun,
					beginArgs({
						messageId: fixture.messageId,
						requestId: `blocked-${status}`,
						startedAt: now + 20_000 + index,
					}),
				);
			expect(result).toEqual({
				status: "blocked",
				reason: "not_eligible",
			});
		}
	});

	test("is idempotent for one request ID and blocks a different concurrent request", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 10);
		const fixture = await seedFixture(t, now);
		const identity = t.withIdentity(asUserIdentity(fixture.memberUserId));
		const args = beginArgs({
			messageId: fixture.messageId,
			requestId: "same-request",
			startedAt: now + 1_000,
		});

		const first = await identity.mutation(
			internal.ingestion.beginManualReprocessRun,
			args,
		);
		expect(first.status).toBe("started");
		if (first.status !== "started") throw new Error("Expected a started run");

		const retryWhileRunning = await identity.mutation(
			internal.ingestion.beginManualReprocessRun,
			args,
		);
		expect(retryWhileRunning).toEqual({
			status: "already_processing",
			runId: first.runId,
		});

		const differentRequest = await identity.mutation(
			internal.ingestion.beginManualReprocessRun,
			beginArgs({
				messageId: fixture.messageId,
				requestId: "different-request",
				startedAt: now + 2_000,
			}),
		);
		expect(differentRequest).toEqual({
			status: "already_processing",
			runId: first.runId,
		});

		await t.mutation(internal.ingestion.completeExtractionRun, {
			runId: first.runId,
			messageId: fixture.messageId,
			candidates: [
				candidate({ title: "Return the slip", sourceFingerprint: "new-slip" }),
			],
			finishedAt: now + 3_000,
		});
		const retryAfterCompletion = await identity.mutation(
			internal.ingestion.beginManualReprocessRun,
			args,
		);
		expect(retryAfterCompletion).toMatchObject({
			status: "completed",
			runId: first.runId,
		});

		await t.run(async (ctx) => {
			const runs = await ctx.db
				.query("messageExtractionRuns")
				.withIndex("by_messageId", (q) => q.eq("messageId", fixture.messageId))
				.collect();
			expect(runs).toHaveLength(1);
		});
	});

	test("fails a same-request retry after the stale threshold and releases its reservation", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 10, 30);
		const fixture = await seedFixture(t, now);
		const identity = t.withIdentity(asUserIdentity(fixture.memberUserId));
		const startedAt = now + 1_000;
		const args = beginArgs({
			messageId: fixture.messageId,
			requestId: "same-stale-request",
			startedAt,
		});

		const first = await identity.mutation(
			internal.ingestion.beginManualReprocessRun,
			args,
		);
		expect(first.status).toBe("started");
		if (first.status !== "started") throw new Error("Expected a started run");

		const staleRetry = await identity.mutation(
			internal.ingestion.beginManualReprocessRun,
			{
				...args,
				startedAt: startedAt + STALE_RUN_MS,
			},
		);
		expect(staleRetry).toEqual({
			status: "failed",
			runId: first.runId,
			failureCode: "stale_timeout",
		});

		await t.run(async (ctx) => {
			const run = await ctx.db.get(first.runId);
			expect(run).toMatchObject({
				status: "failed",
				failureCode: "stale_timeout",
				finishedAt: startedAt + STALE_RUN_MS,
			});
			const message = await ctx.db.get(fixture.messageId);
			expect(message?.status).toBe("processed");
			expect(message?.usageReservedAt).toBeUndefined();
			const reservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) =>
					q.eq("opKey", `email:${fixture.messageId}`),
				)
				.unique();
			expect(reservation?.status).toBe("released");
		});
	});

	test("releases a stale reservation before rejecting a different request as rate limited", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 10, 40);
		const fixture = await seedFixture(t, now);
		const identity = t.withIdentity(asUserIdentity(fixture.memberUserId));
		const staleStartedAt = now + 1_000;
		const stale = await identity.mutation(
			internal.ingestion.beginManualReprocessRun,
			beginArgs({
				messageId: fixture.messageId,
				requestId: "stale-before-rate-limit",
				startedAt: staleStartedAt,
			}),
		);
		expect(stale.status).toBe("started");
		if (stale.status !== "started") throw new Error("Expected a started run");

		await t.run(async (ctx) => {
			for (let index = 0; index < 2; index += 1) {
				await ctx.db.insert("messageExtractionRuns", {
					messageId: fixture.messageId,
					householdId: fixture.householdId,
					sourceId: fixture.sourceId,
					trigger: "manualReprocess",
					actorUserId: fixture.memberUserId,
					requestId: `terminal-before-rate-limit-${index}`,
					provider: "test-provider",
					model: "test-model",
					promptVersion: "email-extraction-manual-focus-v1",
					inputHash: `terminal-input-${index}`,
					status: "completed",
					startedAt: staleStartedAt + (index + 1) * 1_000,
					finishedAt: staleStartedAt + (index + 1) * 1_000 + 500,
					candidateCount: 0,
				});
			}
			const message = await ctx.db.get(fixture.messageId);
			expect(message?.usageReservedAt).toBe(staleStartedAt);
			const reservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) =>
					q.eq("opKey", `email:${fixture.messageId}`),
				)
				.unique();
			expect(reservation?.status).toBe("reserved");
		});

		const limitedAt = staleStartedAt + STALE_RUN_MS;
		const limited = await identity.mutation(
			internal.ingestion.beginManualReprocessRun,
			beginArgs({
				messageId: fixture.messageId,
				requestId: "different-rate-limited-request",
				startedAt: limitedAt,
			}),
		);
		expect(limited).toEqual({
			status: "rate_limited",
			retryAt: staleStartedAt + DAY_MS,
		});

		await t.run(async (ctx) => {
			const staleRun = await ctx.db.get(stale.runId);
			expect(staleRun).toMatchObject({
				status: "failed",
				failureCode: "stale_timeout",
				finishedAt: limitedAt,
			});
			const message = await ctx.db.get(fixture.messageId);
			expect(message?.status).toBe("processed");
			expect(message?.usageReservedAt).toBeUndefined();
			const reservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) =>
					q.eq("opKey", `email:${fixture.messageId}`),
				)
				.unique();
			expect(reservation?.status).toBe("released");
			const runs = await ctx.db
				.query("messageExtractionRuns")
				.withIndex("by_messageId", (q) => q.eq("messageId", fixture.messageId))
				.collect();
			expect(runs).toHaveLength(3);
		});
	});

	test("automatic run start reuses a live manual run and starts after it becomes stale", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 10, 45);
		const fixture = await seedFixture(t, now);
		const manualStartedAt = now + 1_000;
		const manual = await t
			.withIdentity(asUserIdentity(fixture.memberUserId))
			.mutation(
				internal.ingestion.beginManualReprocessRun,
				beginArgs({
					messageId: fixture.messageId,
					requestId: "manual-before-automatic",
					startedAt: manualStartedAt,
				}),
			);
		expect(manual.status).toBe("started");
		if (manual.status !== "started") throw new Error("Expected a started run");

		const automaticArgs = {
			messageId: fixture.messageId,
			householdId: fixture.householdId,
			sourceId: fixture.sourceId,
			provider: "test-provider",
			model: "test-model",
			promptVersion: "automatic-v2",
			inputHash: "automatic-input",
			startedAt: manualStartedAt + 1_000,
		};
		const whileManualIsLive = await t.mutation(
			internal.ingestion.startExtractionRun,
			automaticArgs,
		);
		expect(whileManualIsLive).toEqual({
			status: "existing",
			runId: manual.runId,
		});

		const afterManualIsStale = await t.mutation(
			internal.ingestion.startExtractionRun,
			{
				...automaticArgs,
				startedAt: manualStartedAt + STALE_RUN_MS,
			},
		);
		expect(afterManualIsStale.status).toBe("started");
		if (afterManualIsStale.status !== "started") {
			throw new Error("Expected a new automatic run");
		}
		expect(afterManualIsStale.runId).not.toBe(manual.runId);

		await t.run(async (ctx) => {
			const staleManual = await ctx.db.get(manual.runId);
			expect(staleManual).toMatchObject({
				status: "failed",
				failureCode: "stale_timeout",
				finishedAt: manualStartedAt + STALE_RUN_MS,
			});
			const automatic = await ctx.db.get(afterManualIsStale.runId);
			expect(automatic).toMatchObject({
				status: "running",
				promptVersion: "automatic-v2",
				inputHash: "automatic-input",
			});
			expect(automatic?.trigger).toBeUndefined();
			const runs = await ctx.db
				.query("messageExtractionRuns")
				.withIndex("by_messageId", (q) => q.eq("messageId", fixture.messageId))
				.collect();
			expect(runs).toHaveLength(2);
		});
	});

	test("limits a message to three started manual runs in a rolling day", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 11);
		const fixture = await seedFixture(t, now);
		const identity = t.withIdentity(asUserIdentity(fixture.memberUserId));
		const startedAt = now + 1_000;

		for (let index = 0; index < 3; index += 1) {
			const result = await identity.mutation(
				internal.ingestion.beginManualReprocessRun,
				beginArgs({
					messageId: fixture.messageId,
					requestId: `rate-limit-${index}`,
					startedAt: startedAt + index * 1_000,
				}),
			);
			expect(result.status).toBe("started");
			if (result.status !== "started")
				throw new Error("Expected a started run");
			await t.run(async (ctx) => {
				await ctx.db.patch(result.runId, {
					status: "completed",
					finishedAt: startedAt + index * 1_000 + 500,
				});
			});
		}

		const limited = await identity.mutation(
			internal.ingestion.beginManualReprocessRun,
			beginArgs({
				messageId: fixture.messageId,
				requestId: "rate-limit-fourth",
				startedAt: startedAt + 3_000,
			}),
		);
		expect(limited).toEqual({
			status: "rate_limited",
			retryAt: startedAt + DAY_MS,
		});
	});

	test("trims guidance and links its feedback flag to the actor and prior run", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 12);
		const fixture = await seedFixture(t, now, "needsReview");
		const priorRunId = await t.run(async (ctx) =>
			ctx.db.insert("messageExtractionRuns", {
				messageId: fixture.messageId,
				householdId: fixture.householdId,
				sourceId: fixture.sourceId,
				provider: "test-provider",
				model: "test-model",
				promptVersion: "automatic-v1",
				inputHash: "prior-input",
				status: "completed",
				startedAt: now,
				finishedAt: now + 500,
				candidateCount: 0,
			}),
		);

		const result = await t
			.withIdentity(asUserIdentity(fixture.memberUserId))
			.mutation(
				internal.ingestion.beginManualReprocessRun,
				beginArgs({
					messageId: fixture.messageId,
					requestId: "guided-request",
					guidance: "  It missed the permission slip deadline.  ",
					guidanceHash: "guidance-sha256",
					startedAt: now + 1_000,
				}),
			);
		expect(result.status).toBe("started");
		if (result.status !== "started") throw new Error("Expected a started run");

		await t.run(async (ctx) => {
			const run = await ctx.db.get(result.runId);
			expect(run).toMatchObject({
				trigger: "manualReprocess",
				actorUserId: fixture.memberUserId,
				requestId: "guided-request",
				baseRunId: priorRunId,
				guidanceHash: "guidance-sha256",
			});
			expect(run?.requestFlagId).toBeDefined();
			if (!run?.requestFlagId) throw new Error("Expected a guidance flag");
			const flag = await ctx.db.get(run.requestFlagId);
			expect(flag).toMatchObject({
				householdId: fixture.householdId,
				messageId: fixture.messageId,
				runId: priorRunId,
				actorUserId: fixture.memberUserId,
				category: "manual_reprocess",
				comment: "It missed the permission slip deadline.",
			});
		});
	});

	test("completion preserves old decisions, inserts only novel fingerprints, and is idempotent", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 13);
		const fixture = await seedFixture(t, now, "needsReview");
		const prior = await t.run(async (ctx) => {
			const runId = await ctx.db.insert("messageExtractionRuns", {
				messageId: fixture.messageId,
				householdId: fixture.householdId,
				sourceId: fixture.sourceId,
				provider: "test-provider",
				model: "test-model",
				promptVersion: "automatic-v1",
				inputHash: "prior-input",
				status: "completed",
				startedAt: now,
				finishedAt: now + 500,
				candidateCount: 3,
			});
			const ids = [] as Id<"extractionCandidates">[];
			for (const [index, status] of (
				["promoted", "dismissed", "pendingReview"] as const
			).entries()) {
				ids.push(
					await ctx.db.insert("extractionCandidates", {
						householdId: fixture.householdId,
						sourceId: fixture.sourceId,
						messageId: fixture.messageId,
						runId,
						status,
						actionability: "action",
						itemType: "task",
						title: `Prior ${status}`,
						requiresReview: true,
						sourceFingerprint: `existing-${index}`,
						createdAt: now,
						updatedAt: now,
					}),
				);
			}
			return { runId, ids };
		});

		const begin = await t
			.withIdentity(asUserIdentity(fixture.memberUserId))
			.mutation(
				internal.ingestion.beginManualReprocessRun,
				beginArgs({
					messageId: fixture.messageId,
					requestId: "completion-request",
					startedAt: now + 1_000,
				}),
			);
		expect(begin.status).toBe("started");
		if (begin.status !== "started") throw new Error("Expected a started run");

		const completionArgs = {
			runId: begin.runId,
			messageId: fixture.messageId,
			candidates: [
				candidate({
					title: "Duplicate promoted",
					sourceFingerprint: "existing-0",
				}),
				candidate({
					title: "Duplicate dismissed",
					sourceFingerprint: "existing-1",
				}),
				candidate({
					title: "Duplicate pending",
					sourceFingerprint: "existing-2",
				}),
				candidate({
					title: "New permission slip deadline",
					sourceFingerprint: "new-deadline",
					requiresReview: false,
				}),
			],
			finishedAt: now + 2_000,
		};
		const completed = await t.mutation(
			internal.ingestion.completeExtractionRun,
			completionArgs,
		);
		expect(completed.candidateIds).toHaveLength(1);
		const repeated = await t.mutation(
			internal.ingestion.completeExtractionRun,
			completionArgs,
		);
		expect(repeated).toEqual(completed);

		await t.run(async (ctx) => {
			const message = await ctx.db.get(fixture.messageId);
			expect(message?.status).toBe("needsReview");
			expect(message?.usageReservedAt).toBeUndefined();
			expect(message?.usageCountedAt).toBe(now + 2_000);
			const run = await ctx.db.get(begin.runId);
			expect(run).toMatchObject({
				status: "completed",
				candidateCount: 1,
			});
			const previousCandidates = await Promise.all(
				prior.ids.map((candidateId) => ctx.db.get(candidateId)),
			);
			expect(previousCandidates.map((row) => row?.status)).toEqual([
				"promoted",
				"dismissed",
				"pendingReview",
			]);
			const allCandidates = await ctx.db
				.query("extractionCandidates")
				.withIndex("by_messageId", (q) => q.eq("messageId", fixture.messageId))
				.collect();
			expect(allCandidates).toHaveLength(4);
			expect(
				allCandidates.filter((row) => row.sourceFingerprint === "new-deadline"),
			).toHaveLength(1);
			expect(completed.candidateIds).toEqual([
				allCandidates.find((row) => row.sourceFingerprint === "new-deadline")
					?._id,
			]);
			const usageReservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) =>
					q.eq("opKey", `email:${fixture.messageId}`),
				)
				.unique();
			expect(usageReservation?.status).toBe("counted");
			const notificationDeliveries = await ctx.db
				.query("notificationDeliveries")
				.collect();
			expect(notificationDeliveries).toEqual([]);
		});
	});

	test("duplicate-only review candidates do not move a processed message back to review", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 13, 30);
		const fixture = await seedFixture(t, now, "processed");
		await t.run(async (ctx) => {
			const priorRunId = await ctx.db.insert("messageExtractionRuns", {
				messageId: fixture.messageId,
				householdId: fixture.householdId,
				sourceId: fixture.sourceId,
				provider: "test-provider",
				model: "test-model",
				promptVersion: "automatic-v1",
				inputHash: "prior-duplicate-input",
				status: "completed",
				startedAt: now,
				finishedAt: now + 500,
				candidateCount: 1,
			});
			await ctx.db.insert("extractionCandidates", {
				householdId: fixture.householdId,
				sourceId: fixture.sourceId,
				messageId: fixture.messageId,
				runId: priorRunId,
				status: "dismissed",
				actionability: "action",
				itemType: "task",
				title: "Already reviewed deadline",
				requiresReview: true,
				sourceFingerprint: "duplicate-review-fingerprint",
				createdAt: now,
				updatedAt: now,
			});
		});

		const begin = await t
			.withIdentity(asUserIdentity(fixture.memberUserId))
			.mutation(
				internal.ingestion.beginManualReprocessRun,
				beginArgs({
					messageId: fixture.messageId,
					requestId: "duplicate-only-request",
					startedAt: now + 1_000,
				}),
			);
		expect(begin.status).toBe("started");
		if (begin.status !== "started") throw new Error("Expected a started run");

		const completed = await t.mutation(
			internal.ingestion.completeExtractionRun,
			{
				runId: begin.runId,
				messageId: fixture.messageId,
				candidates: [
					candidate({
						title: "Duplicate deadline",
						sourceFingerprint: "duplicate-review-fingerprint",
						requiresReview: true,
					}),
				],
				finishedAt: now + 2_000,
			},
		);
		expect(completed.candidateIds).toEqual([]);

		await t.run(async (ctx) => {
			const message = await ctx.db.get(fixture.messageId);
			expect(message?.status).toBe("processed");
			const run = await ctx.db.get(begin.runId);
			expect(run).toMatchObject({ status: "completed", candidateCount: 0 });
		});
	});

	test("manual failure preserves message state and releases only a live reservation", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 14);
		const errored = await seedFixture(t, now, "error");
		const errorBegin = await t
			.withIdentity(asUserIdentity(errored.memberUserId))
			.mutation(
				internal.ingestion.beginManualReprocessRun,
				beginArgs({
					messageId: errored.messageId,
					requestId: "failed-error-request",
					startedAt: now + 1_000,
				}),
			);
		expect(errorBegin.status).toBe("started");
		if (errorBegin.status !== "started")
			throw new Error("Expected a started run");

		await t.mutation(internal.ingestion.failExtractionRun, {
			runId: errorBegin.runId,
			messageId: errored.messageId,
			errorMessage: "Provider unavailable",
			failureCode: "provider_failed",
			finishedAt: now + 2_000,
		});

		const processed = await seedFixture(t, now + 10_000, "processed");
		await t.run(async (ctx) => {
			await ctx.db.patch(processed.messageId, {
				usagePeriod: "2026-07",
				usageCountedAt: now,
			});
			await ctx.db.insert("householdAiUsage", {
				householdId: processed.householdId,
				period: "2026-07",
				completedUnits: 1,
				reservedUnits: 0,
				emailExtractionCompletedUnits: 1,
				emailExtractionReservedUnits: 0,
				aiRequestCompletedUnits: 0,
				aiRequestReservedUnits: 0,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("aiUsageReservations", {
				opKey: `email:${processed.messageId}`,
				householdId: processed.householdId,
				period: "2026-07",
				kind: "emailExtraction",
				units: 1,
				status: "counted",
				reservedAt: now - 1_000,
				countedAt: now,
			});
		});
		const processedBegin = await t
			.withIdentity(asUserIdentity(processed.memberUserId))
			.mutation(
				internal.ingestion.beginManualReprocessRun,
				beginArgs({
					messageId: processed.messageId,
					requestId: "failed-processed-request",
					startedAt: now + 11_000,
				}),
			);
		expect(processedBegin.status).toBe("started");
		if (processedBegin.status !== "started") {
			throw new Error("Expected a started run");
		}
		await t.mutation(internal.ingestion.failExtractionRun, {
			runId: processedBegin.runId,
			messageId: processed.messageId,
			errorMessage: "Timed out",
			failureCode: "timeout",
			finishedAt: now + 12_000,
		});

		await t.run(async (ctx) => {
			const erroredMessage = await ctx.db.get(errored.messageId);
			expect(erroredMessage?.status).toBe("error");
			expect(erroredMessage?.usageReservedAt).toBeUndefined();
			const released = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) =>
					q.eq("opKey", `email:${errored.messageId}`),
				)
				.unique();
			expect(released?.status).toBe("released");

			const processedMessage = await ctx.db.get(processed.messageId);
			expect(processedMessage?.status).toBe("processed");
			expect(processedMessage?.usageCountedAt).toBe(now);
			expect(processedMessage?.usageReservedAt).toBeUndefined();
			const counted = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) =>
					q.eq("opKey", `email:${processed.messageId}`),
				)
				.unique();
			expect(counted?.status).toBe("counted");
			const usage = await ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", processed.householdId).eq("period", "2026-07"),
				)
				.unique();
			expect(usage).toMatchObject({
				completedUnits: 1,
				reservedUnits: 0,
				emailExtractionCompletedUnits: 1,
				emailExtractionReservedUnits: 0,
			});
		});
	});

	test("preserves an existing skipped attachment when retry preparation is pending", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 6, 13, 15);
		const fixture = await seedFixture(t, now, "processed");
		const attachmentExtractionId = await t.run(async (ctx) =>
			ctx.db.insert("messageAttachmentExtractions", {
				householdId: fixture.householdId,
				sourceId: fixture.sourceId,
				messageId: fixture.messageId,
				providerAttachmentId: "skipped-attachment",
				filename: "logo.png",
				contentType: "image/png",
				status: "skipped",
				skipReason: "likely_inline_asset",
				createdAt: now,
				updatedAt: now,
			}),
		);

		const prepared = await t.mutation(
			internal.attachment_extractions.prepareAttachmentExtraction,
			{
				householdId: fixture.householdId,
				sourceId: fixture.sourceId,
				messageId: fixture.messageId,
				providerAttachmentId: "skipped-attachment",
				filename: "logo-updated.png",
				contentType: "image/png",
				status: "pending",
				preserveSkipped: true,
				nowTs: now + 1_000,
			},
		);
		expect(prepared).toEqual({
			attachmentExtractionId,
			status: "skipped",
			shouldProcess: false,
		});

		await t.run(async (ctx) => {
			const attachment = await ctx.db.get(attachmentExtractionId);
			expect(attachment).toMatchObject({
				status: "skipped",
				skipReason: "likely_inline_asset",
				filename: "logo-updated.png",
				updatedAt: now + 1_000,
			});
		});
	});
});
