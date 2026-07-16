import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|preview-test`,
	tokenIdentifier: `test|${userId}`,
});

afterEach(() => vi.unstubAllEnvs());

async function seed(args: { cohort?: "v2" } = {}) {
	const t = convexTest(schema, modules);
	const now = 1_712_700_000_000;
	const seeded = await t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Preview Creator",
			email: "preview@example.com",
			tokenIdentifier: "test|preview-creator",
			mobileOnboardingCohort: args.cohort,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Preview House",
			createdBy: userId,
			timezone: "UTC",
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
			kind: "forwardingEmail",
			status: "active",
			forwardingAddress: "preview@inbox.solenne.life",
			createdAt: now,
			updatedAt: now,
		});
		return { userId, householdId, sourceId, now };
	});
	return { t, ...seeded };
}

async function insertPreviewRun(
	t: ReturnType<typeof convexTest>,
	args: Awaited<ReturnType<typeof seed>>,
) {
	return await t.run(async (ctx) => {
		const messageId = await ctx.db.insert("messages", {
			householdId: args.householdId,
			sourceId: args.sourceId,
			status: "received",
			subject: "School notice",
			contentTruncated: false,
			hasAttachments: false,
			attachmentCount: 0,
			receivedAt: args.now,
			previewExtraction: true,
		});
		const runId = await ctx.db.insert("messageExtractionRuns", {
			messageId,
			householdId: args.householdId,
			sourceId: args.sourceId,
			provider: "test",
			model: "test",
			promptVersion: "v1",
			inputHash: "preview-hash",
			status: "running",
			startedAt: args.now,
			candidateCount: 0,
		});
		return { messageId, runId };
	});
}

async function upsertPreviewMessage(
	t: ReturnType<typeof convexTest>,
	args: Awaited<ReturnType<typeof seed>>,
	input: { subject: string; externalMessageId: string },
) {
	return await t.mutation(internal.forwarding.upsertForwardedMessage, {
		householdId: args.householdId,
		sourceId: args.sourceId,
		subject: input.subject,
		externalMessageId: input.externalMessageId,
		contentTruncated: false,
		hasAttachments: false,
		attachmentCount: 0,
		attachmentDescriptors: [],
		receivedAt: args.now,
		previewExtraction: true,
	});
}

test("tryReservePreviewExtraction reserves three eligible v2 attempts and then denies", async () => {
	const seeded = await seed({ cohort: "v2" });
	for (let attempt = 1; attempt <= 3; attempt += 1) {
		expect(
			await seeded.t.mutation(internal.billing.tryReservePreviewExtraction, {
				householdId: seeded.householdId,
				sourceId: seeded.sourceId,
				externalMessageId: `attempt-${attempt}`,
			}),
		).toEqual({ reserved: true });
	}
	expect(
		await seeded.t.mutation(internal.billing.tryReservePreviewExtraction, {
			householdId: seeded.householdId,
			sourceId: seeded.sourceId,
			externalMessageId: "attempt-4",
		}),
	).toEqual({ reserved: false });
	await seeded.t.run(async (ctx) => {
		expect(
			(await ctx.db.get(seeded.householdId))?.previewExtractionAttempts,
		).toBe(3);
		await ctx.db.patch(seeded.householdId, {
			previewExtractionSucceededAt: seeded.now,
		});
	});
	expect(
		await seeded.t.mutation(internal.billing.tryReservePreviewExtraction, {
			householdId: seeded.householdId,
			sourceId: seeded.sourceId,
			externalMessageId: "attempt-5",
		}),
	).toEqual({ reserved: false });
});

test("tryReservePreviewExtraction re-issues the original decision for a redelivered message without consuming attempts", async () => {
	const seeded = await seed({ cohort: "v2" });
	// First delivery of a preview email reserves attempt 1 and stores the message.
	expect(
		await seeded.t.mutation(internal.billing.tryReservePreviewExtraction, {
			householdId: seeded.householdId,
			sourceId: seeded.sourceId,
			externalMessageId: "dup-preview",
		}),
	).toEqual({ reserved: true });
	await upsertPreviewMessage(seeded.t, seeded, {
		subject: "Redelivered notice",
		externalMessageId: "dup-preview",
	});
	// Webhook redelivery: same message id must stay previewed without a new attempt.
	expect(
		await seeded.t.mutation(internal.billing.tryReservePreviewExtraction, {
			householdId: seeded.householdId,
			sourceId: seeded.sourceId,
			externalMessageId: "dup-preview",
		}),
	).toEqual({ reserved: true });
	// A message that was stored withheld stays withheld on redelivery.
	await seeded.t.mutation(internal.forwarding.upsertForwardedMessage, {
		householdId: seeded.householdId,
		sourceId: seeded.sourceId,
		subject: "Withheld notice",
		externalMessageId: "dup-withheld",
		contentTruncated: false,
		hasAttachments: false,
		attachmentCount: 0,
		attachmentDescriptors: [],
		receivedAt: seeded.now,
		withheld: true,
	});
	expect(
		await seeded.t.mutation(internal.billing.tryReservePreviewExtraction, {
			householdId: seeded.householdId,
			sourceId: seeded.sourceId,
			externalMessageId: "dup-withheld",
		}),
	).toEqual({ reserved: false });
	await seeded.t.run(async (ctx) => {
		expect(
			(await ctx.db.get(seeded.householdId))?.previewExtractionAttempts,
		).toBe(1);
	});
});

test("tryReservePreviewExtraction denies non-v2, active-entitlement, and previously trialed households", async () => {
	const nonV2 = await seed();
	expect(
		await nonV2.t.mutation(internal.billing.tryReservePreviewExtraction, {
			householdId: nonV2.householdId,
			sourceId: nonV2.sourceId,
			externalMessageId: "non-v2",
		}),
	).toEqual({ reserved: false });

	const entitled = await seed({ cohort: "v2" });
	await entitled.t.mutation(internal.billing.grantComp, {
		householdId: entitled.householdId,
		reason: "test",
	});
	expect(
		await entitled.t.mutation(internal.billing.tryReservePreviewExtraction, {
			householdId: entitled.householdId,
			sourceId: entitled.sourceId,
			externalMessageId: "entitled",
		}),
	).toEqual({ reserved: false });

	const previouslyTrialed = await seed({ cohort: "v2" });
	await previouslyTrialed.t.run(async (ctx) => {
		await ctx.db.insert("householdBillingAccess", {
			householdId: previouslyTrialed.householdId,
			plan: "none",
			status: "expired",
			source: "revenuecat",
			entitlementActive: false,
			lastSyncedAt: previouslyTrialed.now,
			lastKnownGoodActive: false,
			lastKnownGoodAt: previouslyTrialed.now,
		});
	});
	expect(
		await previouslyTrialed.t.mutation(
			internal.billing.tryReservePreviewExtraction,
			{
				householdId: previouslyTrialed.householdId,
				sourceId: previouslyTrialed.sourceId,
				externalMessageId: "previously-trialed",
			},
		),
	).toEqual({ reserved: false });
});

test("onMessageIngested bypasses the plan email cap for preview messages under enforcement", async () => {
	vi.stubEnv("ENFORCE_BILLING", "true");
	const seeded = await seed({ cohort: "v2" });
	// Unentitled household → plan "none" → email cap 0. The preview message
	// must sail past the numeric cap; a regular message must still hit it.
	const previewMessageId = await upsertPreviewMessage(seeded.t, seeded, {
		subject: "Preview notice",
		externalMessageId: "cap-bypass-preview",
	});
	const regularMessageId = await seeded.t.mutation(
		internal.forwarding.upsertForwardedMessage,
		{
			householdId: seeded.householdId,
			sourceId: seeded.sourceId,
			subject: "Regular notice",
			externalMessageId: "cap-regular",
			contentTruncated: false,
			hasAttachments: false,
			attachmentCount: 0,
			attachmentDescriptors: [],
			receivedAt: seeded.now,
		},
	);
	await seeded.t.mutation(internal.ingestion.onMessageIngested, {
		messageId: previewMessageId,
	});
	await seeded.t.mutation(internal.ingestion.onMessageIngested, {
		messageId: regularMessageId,
	});
	await seeded.t.run(async (ctx) => {
		expect((await ctx.db.get(previewMessageId))?.status).toBe("received");
		expect((await ctx.db.get(regularMessageId))?.status).toBe("capped");
	});
});

test("preview extraction completion does not count against the metered email allowance", async () => {
	const seeded = await seed({ cohort: "v2" });
	const { messageId, runId } = await insertPreviewRun(seeded.t, seeded);
	await seeded.t.mutation(internal.ingestion.completeExtractionRun, {
		runId,
		messageId,
		candidates: [
			{
				itemType: "task",
				title: "Sign permission slip",
				requiresReview: true,
				sourceFingerprint: "usage-candidate",
			},
		],
		finishedAt: seeded.now + 1,
	});
	await seeded.t.run(async (ctx) => {
		expect((await ctx.db.get(messageId))?.usageCountedAt).toBeUndefined();
		expect(await ctx.db.query("aiUsageReservations").collect()).toHaveLength(0);
		expect(await ctx.db.query("householdAiUsage").collect()).toHaveLength(0);
	});
});

test("capped preview message surfaces the failed state instead of an endless processing spinner", async () => {
	const seeded = await seed({ cohort: "v2" });
	await seeded.t.run(async (ctx) => {
		const messageId = await ctx.db.insert("messages", {
			householdId: seeded.householdId,
			sourceId: seeded.sourceId,
			status: "capped",
			subject: "Capped notice",
			contentTruncated: false,
			hasAttachments: false,
			attachmentCount: 0,
			receivedAt: seeded.now,
			previewExtraction: true,
		});
		await ctx.db.patch(seeded.householdId, {
			previewExtractionMessageId: messageId,
		});
	});
	expect(
		await seeded.t
			.withIdentity(asUserIdentity(seeded.userId))
			.query(api.onboarding.getMobileOnboardingState, {}),
	).toMatchObject({
		preview: { state: "failed" },
	});
});

test("preview completion latches success and empty or failed runs enqueue receipts", async () => {
	const seeded = await seed({ cohort: "v2" });
	const empty = await insertPreviewRun(seeded.t, seeded);
	await seeded.t.mutation(internal.ingestion.completeExtractionRun, {
		runId: empty.runId,
		messageId: empty.messageId,
		candidates: [],
		noExtractionReason: "no_candidates_found",
		finishedAt: seeded.now + 1,
	});
	await seeded.t.run(async (ctx) => {
		expect(
			(await ctx.db.get(seeded.householdId))?.previewExtractionSucceededAt,
		).toBeUndefined();
	});
	const success = await insertPreviewRun(seeded.t, seeded);
	await seeded.t.mutation(internal.ingestion.completeExtractionRun, {
		runId: success.runId,
		messageId: success.messageId,
		candidates: [
			{
				itemType: "task",
				title: "Sign permission slip",
				requiresReview: true,
				sourceFingerprint: "success-candidate",
			},
		],
		finishedAt: seeded.now + 2,
	});
	const failed = await insertPreviewRun(seeded.t, seeded);
	await seeded.t.mutation(internal.ingestion.failExtractionRun, {
		runId: failed.runId,
		messageId: failed.messageId,
		errorMessage: "provider failed",
		finishedAt: seeded.now + 3,
	});
	await seeded.t.run(async (ctx) => {
		expect(
			(await ctx.db.get(seeded.householdId))?.previewExtractionSucceededAt,
		).toBe(seeded.now + 2);
		const receipts = await ctx.db
			.query("notificationEvents")
			.withIndex("by_type_and_status", (q) => q.eq("type", "previewReceipt"))
			.take(10);
		expect(receipts.map((event) => event.metadata.outcome).sort()).toEqual([
			"failed",
			"noCandidates",
		]);
	});
});

test("v2 forwarding payload reports waiting, processing, ready, and noResult preview states", async () => {
	const seeded = await seed({ cohort: "v2" });
	const asUser = seeded.t.withIdentity(asUserIdentity(seeded.userId));
	expect(
		await asUser.query(api.onboarding.getMobileOnboardingState, {}),
	).toMatchObject({
		step: "forwarding",
		preview: { state: "waiting" },
	});
	const { messageId, runId } = await insertPreviewRun(seeded.t, seeded);
	await seeded.t.run(async (ctx) =>
		ctx.db.patch(seeded.householdId, { previewExtractionMessageId: messageId }),
	);
	expect(
		await asUser.query(api.onboarding.getMobileOnboardingState, {}),
	).toMatchObject({
		preview: { state: "processing", subject: "School notice" },
	});
	await seeded.t.run(async (ctx) =>
		ctx.db.patch(runId, {
			status: "completed",
			candidateCount: 2,
			finishedAt: seeded.now + 1,
		}),
	);
	expect(
		await asUser.query(api.onboarding.getMobileOnboardingState, {}),
	).toMatchObject({
		preview: { state: "ready", candidateCount: 2, messageId },
	});
	await seeded.t.run(async (ctx) => ctx.db.patch(runId, { candidateCount: 0 }));
	expect(
		await asUser.query(api.onboarding.getMobileOnboardingState, {}),
	).toMatchObject({
		preview: { state: "noResult" },
	});
});

test("latest preview attempt drives the forwarding payload after a zero-result attempt", async () => {
	const seeded = await seed({ cohort: "v2" });
	const firstMessageId = await upsertPreviewMessage(seeded.t, seeded, {
		subject: "First school notice",
		externalMessageId: "preview-first",
	});
	const firstRunId = await seeded.t.run(async (ctx) =>
		ctx.db.insert("messageExtractionRuns", {
			messageId: firstMessageId,
			householdId: seeded.householdId,
			sourceId: seeded.sourceId,
			provider: "test",
			model: "test",
			promptVersion: "v1",
			inputHash: "first-preview",
			status: "running",
			startedAt: seeded.now,
			candidateCount: 0,
		}),
	);
	await seeded.t.mutation(internal.ingestion.completeExtractionRun, {
		runId: firstRunId,
		messageId: firstMessageId,
		candidates: [],
		noExtractionReason: "no_candidates_found",
		finishedAt: seeded.now + 1,
	});
	const secondMessageId = await upsertPreviewMessage(seeded.t, seeded, {
		subject: "Second school notice",
		externalMessageId: "preview-second",
	});
	await seeded.t.run(async (ctx) => {
		const household = await ctx.db.get(seeded.householdId);
		expect(household?.previewExtractionMessageId).toBe(secondMessageId);
		await ctx.db.insert("messageExtractionRuns", {
			messageId: secondMessageId,
			householdId: seeded.householdId,
			sourceId: seeded.sourceId,
			provider: "test",
			model: "test",
			promptVersion: "v1",
			inputHash: "second-preview",
			status: "running",
			startedAt: seeded.now + 2,
			candidateCount: 0,
		});
	});
	expect(
		await seeded.t
			.withIdentity(asUserIdentity(seeded.userId))
			.query(api.onboarding.getMobileOnboardingState, {}),
	).toMatchObject({
		preview: { state: "processing", subject: "Second school notice" },
	});
});

test("sendOnboardingRecoveryEmail is disabled by default and enqueues only for an idle inbox", async () => {
	const seeded = await seed({ cohort: "v2" });
	await seeded.t.mutation(internal.notifications.sendOnboardingRecoveryEmail, {
		householdId: seeded.householdId,
		userId: seeded.userId,
	});
	vi.stubEnv("ONBOARDING_RECOVERY_EMAIL_ENABLED", "true");
	await seeded.t.mutation(internal.notifications.sendOnboardingRecoveryEmail, {
		householdId: seeded.householdId,
		userId: seeded.userId,
	});
	await seeded.t.run(async (ctx) => {
		const event = await ctx.db
			.query("notificationEvents")
			.withIndex("by_idempotencyKey", (q) =>
				q.eq("idempotencyKey", `onboardingRecovery:${seeded.householdId}`),
			)
			.unique();
		expect(event?.type).toBe("onboardingRecovery");
	});
	const arrived = await seed({ cohort: "v2" });
	await arrived.t.run(async (ctx) => {
		await ctx.db.patch(arrived.sourceId, { lastReceivedAt: arrived.now + 1 });
	});
	await arrived.t.mutation(internal.notifications.sendOnboardingRecoveryEmail, {
		householdId: arrived.householdId,
		userId: arrived.userId,
	});
	await arrived.t.run(async (ctx) => {
		const events = await ctx.db
			.query("notificationEvents")
			.withIndex("by_householdId", (q) =>
				q.eq("householdId", arrived.householdId),
			)
			.take(10);
		expect(events).toHaveLength(0);
	});
});
