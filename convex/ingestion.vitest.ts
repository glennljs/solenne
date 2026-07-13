import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

const seedCandidate = async (t: ReturnType<typeof convexTest>, now: number) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Reviewer",
			tokenIdentifier: `test|reviewer-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Home",
			timezone: "Asia/Singapore",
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
		const candidateId = await ctx.db.insert("extractionCandidates", {
			householdId,
			sourceId,
			messageId,
			runId,
			status: "pendingReview",
			actionability: "action",
			itemType: "event",
			title: "School concert",
			summary: "Original summary",
			evidenceText: "Concert starts at 6pm",
			requiresReview: true,
			sourceFingerprint: "fingerprint",
			createdAt: now,
			updatedAt: now,
		});
		return { userId, householdId, sourceId, messageId, runId, candidateId };
	});

const seedMessageOnly = async (
	t: ReturnType<typeof convexTest>,
	now: number,
	status:
		| "received"
		| "processed"
		| "needsReview"
		| "archived"
		| "capped"
		| "error",
) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Reviewer",
			tokenIdentifier: `test|message-only-${status}-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Home",
			timezone: "Asia/Singapore",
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
			status,
			subject: `${status} message`,
			contentTruncated: false,
			hasAttachments: false,
			attachmentCount: 0,
			receivedAt: now,
		});

		return { userId, householdId, sourceId, messageId };
	});

describe("ingestion candidate editing", () => {
	test("uses household timezone when preparing a message for extraction", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const { messageId } = await seedCandidate(t, now);

		const message = await t.query(internal.ingestion.getMessageForExtraction, {
			messageId,
		});

		expect(message?.sourceTimezone).toBe("Asia/Singapore");
		expect(message?.sourceDateFormatPreference).toBe("day_month");
	});

	test("includes completed image attachment text when preparing extraction input", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const { householdId, sourceId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);
		await t.run(async (ctx) => {
			await ctx.db.insert("messageAttachmentExtractions", {
				householdId,
				sourceId,
				messageId,
				providerAttachmentId: "att_1",
				filename: "flyer.jpg",
				contentType: "image/jpeg",
				status: "completed",
				provider: "gemini",
				model: "gemini-2.5-flash-lite",
				inputHash: "hash",
				extractedText: "Permission slip due Monday",
				summary: "Flyer says the permission slip is due Monday.",
				confidenceScore: 0.9,
				createdAt: now,
				updatedAt: now,
			});
		});

		const message = await t.query(internal.ingestion.getMessageForExtraction, {
			messageId,
		});

		expect(message?.attachmentTextBlocks).toEqual([
			{
				filename: "flyer.jpg",
				contentType: "image/jpeg",
				extractedText: "Permission slip due Monday",
				summary: "Flyer says the permission slip is due Monday.",
			},
		]);
	});

	test("promotes the edited candidate fields into the canonical item", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const { userId, messageId, candidateId } = await seedCandidate(t, now);
		const editedStartAt = now + 86_400_000;
		const editedEndAt = editedStartAt + 3_600_000;

		await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.ingestion.updateCandidate, {
				candidateId,
				title: "Updated concert title",
				summary: "Bring snacks",
				location: "Auditorium",
				itemType: "event",
				actionability: "fyi",
				startAt: editedStartAt,
				endAt: editedEndAt,
				dueAt: null,
				allDay: null,
			});

		const editedMessage = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.ingestion.getMessageForReview, { messageId });
		const editedCandidate = editedMessage?.candidates.find(
			(candidate) => candidate._id === candidateId,
		);
		expect(editedCandidate?.itemType).toBe("event");
		expect(editedCandidate?.location).toBe("Auditorium");

		await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.ingestion.approveCandidate, {
				candidateId,
			});

		await t.run(async (ctx) => {
			const candidate = await ctx.db.get(candidateId);
			expect(candidate?.status).toBe("promoted");

			const item = await ctx.db
				.query("items")
				.withIndex("by_messageId", (q) => q.eq("messageId", messageId))
				.unique();

			expect(item?.title).toBe("Updated concert title");
			expect(item?.summary).toBe("Bring snacks");
			expect(item?.location).toBe("Auditorium");
			expect(item?.evidenceText).toBe("Concert starts at 6pm");
			expect(item?.actionability).toBe("fyi");
			expect(item?.type).toBe("event");
			expect(item?.ownerUserId).toBe(userId);
			expect(item?.startAt).toBe(editedStartAt);
			expect(item?.endAt).toBe(editedEndAt);
			expect(item?.dueAt).toBeUndefined();
			expect(item?.primaryDateAt).toBe(editedStartAt);
		});

		const message = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.ingestion.getMessageForReview, { messageId });
		const promotedCandidate = message?.candidates.find(
			(candidate) => candidate._id === candidateId,
		);
		const promotedItem = await t.run(async (ctx) => {
			return await ctx.db
				.query("items")
				.withIndex("by_messageId", (q) => q.eq("messageId", messageId))
				.unique();
		});

		expect(promotedCandidate?.promotedItemId).toBe(promotedItem?._id);
		expect(promotedCandidate?.promotedItem?.itemType).toBe("event");
		expect(promotedCandidate?.promotedItem?.title).toBe(
			"Updated concert title",
		);
		expect(promotedCandidate?.promotedItem?.location).toBe("Auditorium");

		if (!promotedItem) throw new Error("Expected promoted item");
		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.update, {
			itemId: promotedItem._id,
			type: "payment",
			title: "Updated payment title",
			summary: promotedItem.summary ?? null,
			location: promotedItem.location ?? null,
			actionability: "action",
			allDay: null,
			startAt: null,
			endAt: null,
			dueAt: now + 2 * 86_400_000,
		});

		const updatedPromotedMessage = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.ingestion.getMessageForReview, { messageId });
		const updatedPromotedCandidate = updatedPromotedMessage?.candidates.find(
			(candidate) => candidate._id === candidateId,
		);
		expect(updatedPromotedCandidate?.itemType).toBe("event");
		expect(updatedPromotedCandidate?.promotedItem?.itemType).toBe("payment");
		expect(updatedPromotedCandidate?.promotedItem?.title).toBe(
			"Updated payment title",
		);
	});

	test("rejects candidate updates with conflicting start and due dates", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_320_000_000;
		const { userId, candidateId } = await seedCandidate(t, now);

		await expect(
			t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.ingestion.updateCandidate, {
					candidateId,
					title: "Updated concert title",
					summary: "Bring snacks",
					location: "Auditorium",
					itemType: "event",
					actionability: "fyi",
					startAt: now + 86_400_000,
					endAt: null,
					dueAt: now + 2 * 86_400_000,
					allDay: null,
				}),
		).rejects.toThrow("Choose either a start date or a due date");
	});

	test("restoreCandidate returns a dismissed candidate to pending review", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_322_000_000;
		const { userId, candidateId } = await seedCandidate(t, now);

		await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.ingestion.dismissCandidate, { candidateId });
		await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.ingestion.restoreCandidate, { candidateId });

		await t.run(async (ctx) => {
			const candidate = await ctx.db.get(candidateId);
			expect(candidate?.status).toBe("pendingReview");
		});
	});

	test("restoreCandidate refuses candidates that are not dismissed", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_324_000_000;
		const { userId, candidateId } = await seedCandidate(t, now);

		await expect(
			t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.ingestion.restoreCandidate, { candidateId }),
		).rejects.toThrow("Candidate is not dismissed");
	});

	test("restoreCandidate rejects users outside the household", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_326_000_000;
		const { userId, candidateId } = await seedCandidate(t, now);
		const outsider = await seedCandidate(t, now + 1);

		await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.ingestion.dismissCandidate, { candidateId });

		await expect(
			t
				.withIdentity(asUserIdentity(outsider.userId))
				.mutation(api.ingestion.restoreCandidate, { candidateId }),
		).rejects.toThrow("Not a member of this household");
	});

	test("stores no-extraction reason for completed zero-candidate runs", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_330_000_000;
		const { householdId, sourceId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);
		const runId = await t.run(async (ctx) =>
			ctx.db.insert("messageExtractionRuns", {
				messageId,
				householdId,
				sourceId,
				provider: "test",
				model: "test-model",
				promptVersion: "v1",
				inputHash: "hash",
				status: "running",
				startedAt: now,
				candidateCount: 0,
			}),
		);

		await t.mutation(internal.ingestion.completeExtractionRun, {
			runId,
			messageId,
			candidates: [],
			noExtractionReason: "no_actionable_items_found",
			finishedAt: now + 1_000,
		});

		await t.run(async (ctx) => {
			const run = await ctx.db.get(runId);
			expect(run?.candidateCount).toBe(0);
			expect(run?.noExtractionReason).toBe("no_actionable_items_found");
		});
	});

	test("returns latest extraction run summary with message review data", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_340_000_000;
		const { userId, householdId, sourceId, messageId } = await seedCandidate(
			t,
			now,
		);

		const latestRunId = await t.run(async (ctx) => {
			return await ctx.db.insert("messageExtractionRuns", {
				messageId,
				householdId,
				sourceId,
				provider: "test",
				model: "test-model",
				promptVersion: "v2",
				inputHash: "hash-2",
				status: "completed",
				startedAt: now + 1_000,
				finishedAt: now + 2_000,
				candidateCount: 0,
				noExtractionReason: "insufficient_content",
			});
		});

		const message = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.ingestion.getMessageForReview, { messageId });

		expect(message).toMatchObject({
			status: "needsReview",
			isExtractionProcessing: false,
			extractionRun: {
				status: "completed",
				candidateCount: 0,
				noExtractionReason: "insufficient_content",
			},
		});
		expect(message?.extractionRun).toEqual({
			status: "completed",
			candidateCount: 0,
			noExtractionReason: "insufficient_content",
		});
		await t.run(async (ctx) => {
			expect(await ctx.db.get(latestRunId)).not.toBeNull();
		});
	});

	test("marks review data as processing for received messages without runs", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_350_000_000;
		const { userId, messageId } = await seedMessageOnly(t, now, "received");

		const message = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.ingestion.getMessageForReview, { messageId });

		expect(message).toMatchObject({
			status: "received",
			extractionRun: null,
			isExtractionProcessing: true,
		});
	});

	test("marks review data as processing for running extraction runs", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_360_000_000;
		const { userId, householdId, sourceId, messageId } = await seedCandidate(
			t,
			now,
		);

		await t.run(async (ctx) => {
			await ctx.db.insert("messageExtractionRuns", {
				messageId,
				householdId,
				sourceId,
				provider: "test",
				model: "test-model",
				promptVersion: "v2",
				inputHash: "hash-2",
				status: "running",
				startedAt: now + 1_000,
				candidateCount: 0,
			});
		});

		const message = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.ingestion.getMessageForReview, { messageId });

		expect(message).toMatchObject({
			status: "needsReview",
			isExtractionProcessing: true,
			extractionRun: {
				status: "running",
				candidateCount: 0,
			},
		});
	});

	test("does not mark terminal review states as processing", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_370_000_000;
		const completed = await seedCandidate(t, now);
		const archived = await seedMessageOnly(t, now + 1, "archived");
		const processed = await seedMessageOnly(t, now + 2, "processed");
		const failed = await seedMessageOnly(t, now + 3, "error");

		await t.run(async (ctx) => {
			await ctx.db.insert("messageExtractionRuns", {
				messageId: failed.messageId,
				householdId: failed.householdId,
				sourceId: failed.sourceId,
				provider: "test",
				model: "test-model",
				promptVersion: "v1",
				inputHash: "hash",
				status: "failed",
				errorMessage: "failed",
				startedAt: now + 3,
				finishedAt: now + 4,
				candidateCount: 0,
			});
		});

		for (const { userId, messageId } of [
			completed,
			archived,
			processed,
			failed,
		]) {
			const message = await t
				.withIdentity(asUserIdentity(userId))
				.query(api.ingestion.getMessageForReview, { messageId });
			expect(message?.isExtractionProcessing).toBe(false);
		}
	});

	test("returns processing state with message list rows", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_380_000_000;
		const { userId, householdId, sourceId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);

		await t.run(async (ctx) => {
			await ctx.db.insert("messageExtractionRuns", {
				messageId,
				householdId,
				sourceId,
				provider: "test",
				model: "test-model",
				promptVersion: "v1",
				inputHash: "hash",
				status: "running",
				startedAt: now,
				candidateCount: 0,
			});
		});

		const list = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.ingestion.listMessagesByHousehold, {
				householdId,
				paginationOpts: { numItems: 10, cursor: null },
			});

		expect(list.page[0]).toMatchObject({
			_id: messageId,
			status: "received",
			isExtractionProcessing: true,
			extractionRun: {
				status: "running",
				candidateCount: 0,
			},
		});
	});
});

describe("email usage caps", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(Date.UTC(2026, 4, 13, 12)));
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	test("reserves unlimited email processing capacity before extraction", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { householdId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);

		await t.mutation(internal.ingestion.onMessageIngested, { messageId });

		await t.run(async (ctx) => {
			const message = await ctx.db.get(messageId);
			expect(message?.usagePeriod).toBe("2026-05");
			expect(message?.usageReservedAt).toBeDefined();
			expect(message?.usageCountedAt).toBeUndefined();

			const usage = await ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId).eq("period", "2026-05"),
				)
				.unique();
			expect(usage).toMatchObject({
				householdId,
				period: "2026-05",
				completedUnits: 0,
				reservedUnits: 1,
			});
			const reservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) => q.eq("opKey", `email:${messageId}`))
				.unique();
			expect(reservation).toMatchObject({
				householdId,
				period: "2026-05",
				kind: "emailExtraction",
				units: 1,
				status: "reserved",
			});
		});
	});

	test("serves legacy email usage query shape from the unified meter", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { userId, householdId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);

		await t.mutation(internal.email_usage.reserveEmailProcessingCapacity, {
			householdId,
			messageId,
			nowTs: now,
		});

		const usage = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.email_usage.getHouseholdEmailUsage, {
				householdId,
				nowTs: now,
			});

		expect(usage).toMatchObject({
			householdId,
			period: "2026-05",
			cap: "unlimited",
			completedCount: 0,
			reservedCount: 1,
			remainingCount: "unlimited",
		});
	});

	test("increments completed usage only when extraction succeeds", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { householdId, sourceId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);

		await t.mutation(internal.email_usage.reserveEmailProcessingCapacity, {
			householdId,
			messageId,
			nowTs: now,
		});
		const startedRun = await t.mutation(internal.ingestion.startExtractionRun, {
			messageId,
			householdId,
			sourceId,
			provider: "test",
			model: "test-model",
			promptVersion: "v1",
			inputHash: "hash",
			startedAt: now,
		});
		expect(startedRun.status).toBe("started");
		if (startedRun.status !== "started") throw new Error("Expected run start");
		const runId = startedRun.runId;
		await t.mutation(internal.ingestion.completeExtractionRun, {
			runId,
			messageId,
			candidates: [],
			noExtractionReason: "no_actionable_items_found",
			finishedAt: now + 1_000,
		});

		await t.run(async (ctx) => {
			const message = await ctx.db.get(messageId);
			expect(message?.status).toBe("processed");
			expect(message?.usageReservedAt).toBeUndefined();
			expect(message?.usageCountedAt).toBe(now + 1_000);

			const usage = await ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId).eq("period", "2026-05"),
				)
				.unique();
			expect(usage?.completedUnits).toBe(1);
			expect(usage?.reservedUnits).toBe(0);
			const reservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) => q.eq("opKey", `email:${messageId}`))
				.unique();
			expect(reservation?.status).toBe("counted");
			expect(reservation?.countedAt).toBe(now + 1_000);
		});
	});

	test("counts a legacy reserved message without double-reserving", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { householdId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);
		await t.run(async (ctx) => {
			await ctx.db.patch(messageId, {
				usagePeriod: "2026-05",
				usageReservedAt: now,
			});
			await ctx.db.insert("householdAiUsage", {
				householdId,
				period: "2026-05",
				completedUnits: 0,
				reservedUnits: 1,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.mutation(internal.email_usage.completeEmailProcessingUsage, {
			messageId,
			nowTs: now + 1_000,
		});

		await t.run(async (ctx) => {
			const message = await ctx.db.get(messageId);
			expect(message?.usageReservedAt).toBeUndefined();
			expect(message?.usageCountedAt).toBe(now + 1_000);

			const usage = await ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId).eq("period", "2026-05"),
				)
				.unique();
			expect(usage?.completedUnits).toBe(1);
			expect(usage?.reservedUnits).toBe(0);
			const reservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) => q.eq("opKey", `email:${messageId}`))
				.unique();
			expect(reservation).toMatchObject({
				householdId,
				period: "2026-05",
				kind: "emailExtraction",
				units: 1,
				status: "counted",
				reservedAt: now,
				countedAt: now + 1_000,
			});
		});
	});

	test("releases reserved usage when extraction fails", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { householdId, sourceId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);

		await t.mutation(internal.email_usage.reserveEmailProcessingCapacity, {
			householdId,
			messageId,
			nowTs: now,
		});
		const startedRun = await t.mutation(internal.ingestion.startExtractionRun, {
			messageId,
			householdId,
			sourceId,
			provider: "test",
			model: "test-model",
			promptVersion: "v1",
			inputHash: "hash",
			startedAt: now,
		});
		expect(startedRun.status).toBe("started");
		if (startedRun.status !== "started") throw new Error("Expected run start");
		const runId = startedRun.runId;
		await t.mutation(internal.ingestion.failExtractionRun, {
			runId,
			messageId,
			errorMessage: "provider failed",
			finishedAt: now + 1_000,
		});

		await t.run(async (ctx) => {
			const message = await ctx.db.get(messageId);
			expect(message?.status).toBe("error");
			expect(message?.usageReservedAt).toBeUndefined();
			expect(message?.usageCountedAt).toBeUndefined();

			const usage = await ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId).eq("period", "2026-05"),
				)
				.unique();
			expect(usage?.completedUnits).toBe(0);
			expect(usage?.reservedUnits).toBe(0);
			const reservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) => q.eq("opKey", `email:${messageId}`))
				.unique();
			expect(reservation?.status).toBe("released");
		});
	});

	test("reports no reservation when a future finite cap is exhausted", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { householdId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);
		await t.run(async (ctx) => {
			await ctx.db.patch(householdId, { emailProcessingCap: 1 });
			await ctx.db.insert("householdAiUsage", {
				householdId,
				period: "2026-05",
				completedUnits: 1,
				reservedUnits: 0,
				createdAt: now,
				updatedAt: now,
			});
		});

		const result = await t.mutation(
			internal.email_usage.reserveEmailProcessingCapacity,
			{
				householdId,
				messageId,
				nowTs: now,
			},
		);

		expect(result).toMatchObject({
			reserved: false,
			period: "2026-05",
			cap: 1,
			completedCount: 1,
			reservedCount: 0,
		});
		await t.run(async (ctx) => {
			const reservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) => q.eq("opKey", `email:${messageId}`))
				.unique();
			expect(reservation).toBeNull();
		});
	});

	test("surfaces capped emails for the period via the cap notice", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { userId, householdId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);
		await t.run(async (ctx) => {
			await ctx.db.patch(householdId, { emailProcessingCap: 1 });
			await ctx.db.insert("householdAiUsage", {
				householdId,
				period: "2026-05",
				completedUnits: 1,
				reservedUnits: 0,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.mutation(internal.ingestion.onMessageIngested, { messageId });

		await t.run(async (ctx) => {
			const message = await ctx.db.get(messageId);
			expect(message?.status).toBe("capped");
			// The cap path stamps the period so the notice can scope its count.
			expect(message?.usagePeriod).toBe("2026-05");
		});

		const notice = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.email_usage.getHouseholdCappedEmailNotice, {
				householdId,
				nowTs: now,
			});
		expect(notice).toEqual({ period: "2026-05", cap: 1, cappedCount: 1 });

		// A different period reports nothing, so the notice clears next month.
		const nextMonth = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.email_usage.getHouseholdCappedEmailNotice, {
				householdId,
				nowTs: Date.UTC(2026, 5, 1),
			});
		if (!nextMonth) throw new Error("expected capped email notice");
		expect(nextMonth.cappedCount).toBe(0);
	});
});

describe("image usage caps", () => {
	const seedAttachmentExtraction = async (
		t: ReturnType<typeof convexTest>,
		now: number,
	) => {
		const { householdId, sourceId, messageId } = await seedMessageOnly(
			t,
			now,
			"received",
		);
		const attachmentExtractionId = await t.run(async (ctx) => {
			return await ctx.db.insert("messageAttachmentExtractions", {
				householdId,
				sourceId,
				messageId,
				providerAttachmentId: "att_1",
				filename: "flyer.jpg",
				contentType: "image/jpeg",
				status: "pending",
				createdAt: now,
				updatedAt: now,
			});
		});
		return { householdId, sourceId, messageId, attachmentExtractionId };
	};

	test("reserves unlimited image processing capacity before provider work", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { householdId, attachmentExtractionId } =
			await seedAttachmentExtraction(t, now);

		await t.mutation(internal.image_usage.reserveImageProcessingCapacity, {
			householdId,
			attachmentExtractionId,
			nowTs: now,
		});

		await t.run(async (ctx) => {
			const extraction = await ctx.db.get(attachmentExtractionId);
			expect(extraction?.usagePeriod).toBe("2026-05");
			expect(extraction?.usageReservedAt).toBeDefined();
			expect(extraction?.usageCountedAt).toBeUndefined();

			const usage = await ctx.db
				.query("householdImageUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId).eq("period", "2026-05"),
				)
				.unique();
			expect(usage).toMatchObject({
				householdId,
				period: "2026-05",
				completedCount: 0,
				reservedCount: 1,
			});
		});
	});

	test("increments completed image usage only when provider work succeeds", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { householdId, attachmentExtractionId } =
			await seedAttachmentExtraction(t, now);

		await t.mutation(internal.image_usage.reserveImageProcessingCapacity, {
			householdId,
			attachmentExtractionId,
			nowTs: now,
		});
		await t.mutation(internal.image_usage.completeImageProcessingUsage, {
			attachmentExtractionId,
			nowTs: now + 1_000,
		});

		await t.run(async (ctx) => {
			const extraction = await ctx.db.get(attachmentExtractionId);
			expect(extraction?.usageReservedAt).toBeUndefined();
			expect(extraction?.usageCountedAt).toBe(now + 1_000);

			const usage = await ctx.db
				.query("householdImageUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId).eq("period", "2026-05"),
				)
				.unique();
			expect(usage?.completedCount).toBe(1);
			expect(usage?.reservedCount).toBe(0);
		});
	});

	test("releases reserved image usage when provider work fails", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { householdId, attachmentExtractionId } =
			await seedAttachmentExtraction(t, now);

		await t.mutation(internal.image_usage.reserveImageProcessingCapacity, {
			householdId,
			attachmentExtractionId,
			nowTs: now,
		});
		await t.mutation(internal.image_usage.releaseImageProcessingReservation, {
			attachmentExtractionId,
			nowTs: now + 1_000,
		});

		await t.run(async (ctx) => {
			const extraction = await ctx.db.get(attachmentExtractionId);
			expect(extraction?.usageReservedAt).toBeUndefined();
			expect(extraction?.usageCountedAt).toBeUndefined();

			const usage = await ctx.db
				.query("householdImageUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId).eq("period", "2026-05"),
				)
				.unique();
			expect(usage?.completedCount).toBe(0);
			expect(usage?.reservedCount).toBe(0);
		});
	});

	test("reports no reservation when a finite image cap is exhausted", async () => {
		const t = convexTest(schema, modules);
		const now = Date.UTC(2026, 4, 13);
		const { householdId, attachmentExtractionId } =
			await seedAttachmentExtraction(t, now);
		await t.run(async (ctx) => {
			await ctx.db.patch(householdId, { imageProcessingCap: 1 });
			await ctx.db.insert("householdImageUsage", {
				householdId,
				period: "2026-05",
				completedCount: 1,
				reservedCount: 0,
				createdAt: now,
				updatedAt: now,
			});
		});

		const result = await t.mutation(
			internal.image_usage.reserveImageProcessingCapacity,
			{
				householdId,
				attachmentExtractionId,
				nowTs: now,
			},
		);

		expect(result).toMatchObject({
			reserved: false,
			period: "2026-05",
			cap: 1,
			completedCount: 1,
			reservedCount: 0,
		});
	});
});
