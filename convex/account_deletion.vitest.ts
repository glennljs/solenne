import { register as registerAgentComponent } from "@convex-dev/agent/test";
import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

function asUserIdentity(userId: Id<"users">) {
	return {
		subject: `${userId}|test-session`,
		tokenIdentifier: `test|${userId}`,
	};
}

function createTest() {
	const t = convexTest(schema, modules);
	registerAgentComponent(t);
	return t;
}

afterEach(() => {
	vi.useRealTimers();
});

describe("users.deleteAccount", () => {
	test("blocks the legacy mutation when a solely owned household has active provider billing", async () => {
		const t = createTest();
		const now = 1_711_111_111_111;
		const seeded = await t.run(async (ctx) => {
			const userId = await ctx.db.insert("users", {
				email: "owner@example.com",
				tokenIdentifier: "test|owner-with-billing",
				createdAt: now,
				updatedAt: now,
			});
			const householdId = await ctx.db.insert("households", {
				name: "Paid Home",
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
			await ctx.db.insert("householdBillingAccess", {
				householdId,
				plan: "household",
				status: "active",
				source: "revenuecat",
				entitlementActive: true,
				ownerUserId: userId,
				managedVia: "web",
				willRenew: true,
				currentPeriodEnd: now + 86_400_000,
				lastSyncedAt: now,
				lastKnownGoodActive: true,
			});
			return { userId, householdId };
		});

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.userId))
				.mutation(api.users.deleteAccount, {}),
		).rejects.toThrow("active subscription must be handled");
		await t.run(async (ctx) => {
			expect(await ctx.db.get(seeded.userId)).not.toBeNull();
			expect(await ctx.db.get(seeded.householdId)).not.toBeNull();
		});
	});

	test("fails closed when Stripe is unavailable during an active web deletion preflight", async () => {
		const t = createTest();
		const now = 1_711_111_111_111;
		const userId = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				email: "stripe-owner@example.com",
				tokenIdentifier: "test|stripe-owner",
				createdAt: now,
				updatedAt: now,
			});
			const householdId = await ctx.db.insert("households", {
				name: "Stripe Home",
				timezone: "Asia/Singapore",
				createdBy: ownerId,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("householdMembers", {
				householdId,
				userId: ownerId,
				role: "owner",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});
			await ctx.db.insert("householdBillingAccess", {
				householdId,
				plan: "household",
				status: "active",
				source: "revenuecat",
				entitlementActive: true,
				ownerUserId: ownerId,
				managedVia: "web",
				willRenew: true,
				currentPeriodEnd: now + 86_400_000,
				lastSyncedAt: now,
				lastKnownGoodActive: true,
			});
			return ownerId;
		});

		await expect(
			t
				.withIdentity(asUserIdentity(userId))
				.action(api.account_deletion_actions.requestAccountDeletion, {
					mode: "immediate",
				}),
		).rejects.toThrow("cancellation is temporarily unavailable");
		await t.run(async (ctx) => {
			expect(await ctx.db.get(userId)).not.toBeNull();
		});
	});

	test("the preflight action starts deletion immediately when no provider billing is active", async () => {
		const t = createTest();
		const now = 1_711_111_111_111;
		const userId = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				tokenIdentifier: "test|action-delete-owner",
				createdAt: now,
				updatedAt: now,
			});
			const householdId = await ctx.db.insert("households", {
				name: "Inactive Home",
				timezone: "Asia/Singapore",
				createdBy: ownerId,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("householdMembers", {
				householdId,
				userId: ownerId,
				role: "owner",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});
			await ctx.db.insert("householdBillingAccess", {
				householdId,
				plan: "household",
				status: "expired",
				source: "revenuecat",
				entitlementActive: false,
				ownerUserId: ownerId,
				managedVia: "web",
				willRenew: false,
				currentPeriodEnd: now - 1_000,
				lastSyncedAt: now,
				lastKnownGoodActive: false,
			});
			return ownerId;
		});

		vi.useFakeTimers();
		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.account_deletion_actions.requestAccountDeletion, {
				mode: "period_end",
			});
		await t.finishAllScheduledFunctions(() => {
			vi.runAllTimers();
		});

		expect(result).toEqual({ kind: "deletion_started" });
		await t.run(async (ctx) => {
			expect(await ctx.db.get(userId)).toBeNull();
		});
	});

	test("can cancel a scheduled account deletion without reactivating billing", async () => {
		const t = createTest();
		const now = 1_711_111_111_111;
		const deletionAt = now + 86_400_000;
		const userId = await t.run(
			async (ctx) =>
				await ctx.db.insert("users", {
					tokenIdentifier: "test|scheduled-owner",
					createdAt: now,
					updatedAt: now,
				}),
		);

		vi.useFakeTimers();
		vi.setSystemTime(now);
		await t.mutation(internal.users.scheduleAccountDeletionFromPreflight, {
			userId,
			deletionAt,
		});
		await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.users.cancelScheduledAccountDeletion, {});
		await t.finishAllScheduledFunctions(() => {
			vi.runAllTimers();
		});

		await t.run(async (ctx) => {
			const user = await ctx.db.get(userId);
			expect(user).not.toBeNull();
			expect(user?.accountDeletionScheduledAt).toBeUndefined();
			expect(user?.accountDeletionRequestedAt).toBeUndefined();
		});
	});

	test("removes solely owned household source and ingestion state", async () => {
		const t = createTest();
		const now = 1_711_111_111_111;

		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Owner",
				tokenIdentifier: "test|owner",
				createdAt: now,
				updatedAt: now,
			});
			const memberId = await ctx.db.insert("users", {
				name: "Member",
				tokenIdentifier: "test|member",
				createdAt: now,
				updatedAt: now,
			});
			const householdId = await ctx.db.insert("households", {
				name: "Home",
				timezone: "Asia/Singapore",
				createdBy: ownerId,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("householdMembers", {
				householdId,
				userId: ownerId,
				role: "owner",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});
			await ctx.db.insert("householdMembers", {
				householdId,
				userId: memberId,
				role: "member",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});
			await ctx.db.insert("notificationPrefs", {
				householdId,
				userId: ownerId,
				emailEnabled: true,
				pushEnabled: true,
				digestEnabled: true,
				dueSoonEnabled: true,
				changeSummaryEnabled: true,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("notificationPrefs", {
				householdId,
				userId: memberId,
				emailEnabled: true,
				pushEnabled: false,
				digestEnabled: false,
				dueSoonEnabled: true,
				changeSummaryEnabled: false,
				createdAt: now,
				updatedAt: now,
			});
			const sourceId = await ctx.db.insert("sources", {
				householdId,
				kind: "forwardingEmail",
				status: "active",
				label: "Forwarding Email",
				connectionEmail: "home@inbox.solenne.test",
				forwardingAddress: "home@inbox.solenne.test",
				createdAt: now,
				updatedAt: now,
			});
			const messageId = await ctx.db.insert("messages", {
				householdId,
				sourceId,
				status: "needsReview",
				subject: "Permission slip",
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now,
			});
			const extractionRunId = await ctx.db.insert("messageExtractionRuns", {
				messageId,
				householdId,
				sourceId,
				provider: "openai",
				model: "gpt-5.4",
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
				runId: extractionRunId,
				status: "pendingReview",
				itemType: "form",
				title: "Sign field trip form",
				requiresReview: true,
				sourceFingerprint: "fp-1",
				createdAt: now,
				updatedAt: now,
			});
			const flagId = await ctx.db.insert("extractionFlags", {
				householdId,
				candidateId,
				comment: "Needs review",
				createdAt: now,
			});
			const itemId = await ctx.db.insert("items", {
				householdId,
				sourceId,
				messageId,
				status: "new",
				type: "form",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Field trip form",
				createdAt: now,
				updatedAt: now,
			});
			const itemEventId = await ctx.db.insert("itemEvents", {
				householdId,
				itemId,
				messageId,
				eventType: "created",
				createdAt: now,
			});
			const quickCreateRunId = await ctx.db.insert("quickCreateRuns", {
				householdId,
				actorUserId: ownerId,
				requestId: "req-delete",
				provider: "openrouter",
				model: "test-model",
				promptVersion: "instruction-extraction-v3",
				inputHash: "quick-hash",
				status: "completed",
				draftCount: 1,
				startedAt: now,
				finishedAt: now,
			});
			const householdAiUsageId = await ctx.db.insert("householdAiUsage", {
				householdId,
				period: "2026-06",
				completedUnits: 1,
				reservedUnits: 0,
				createdAt: now,
				updatedAt: now,
			});
			const householdEmailUsageId = await ctx.db.insert("householdEmailUsage", {
				householdId,
				period: "2026-06",
				completedCount: 1,
				reservedCount: 0,
				createdAt: now,
				updatedAt: now,
			});
			const aiUsageReservationId = await ctx.db.insert("aiUsageReservations", {
				opKey: `nlCreate:${quickCreateRunId}`,
				householdId,
				period: "2026-06",
				kind: "nlCreate",
				units: 1,
				status: "counted",
				reservedAt: now,
				countedAt: now,
			});
			const aiUsageEventId = await ctx.db.insert("aiUsageEvents", {
				householdId,
				opKey: `nlCreate:${quickCreateRunId}`,
				kind: "nlCreate",
				provider: "openrouter",
				model: "test-model",
				totalTokens: 42,
				units: 1,
				createdAt: now,
			});
			const billingMetricEventId = await ctx.db.insert("billingMetricEvents", {
				householdId,
				name: "first_useful_email_processed",
				source: "convex",
				period: "2026-06",
				idempotencyKey: `first_useful_email_processed:${householdId}`,
				createdAt: now,
			});
			const billingCostEventId = await ctx.db.insert("billingCostEvents", {
				householdId,
				period: "2026-06",
				feature: "email_extraction",
				provider: "openrouter",
				model: "test-model",
				totalCostUsd: 0.01,
				idempotencyKey: `email_extraction:${extractionRunId}`,
				createdAt: now,
			});
			const billingMetricsSnapshotId = await ctx.db.insert(
				"billingMetricsSnapshots",
				{
					householdId,
					period: "2026-06",
					plan: "household",
					status: "trialing",
					source: "revenuecat",
					entitlementActive: true,
					emailProcessedCount: 1,
					imageProcessedCount: 0,
					aiRequestCount: 0,
					providerCostUsd: 0.01,
					estimatedMonthlyRevenueUsd: 0,
					estimatedGrossMarginUsd: -0.01,
					checkoutPreparedCount: 1,
					trialStartedCount: 1,
					trialConvertedCount: 0,
					unpaidInboundSkipCount: 0,
					supportSignalCount: 0,
					updatedAt: now,
				},
			);
			const householdImageUsageId = await ctx.db.insert("householdImageUsage", {
				householdId,
				period: "2026-06",
				completedCount: 1,
				reservedCount: 0,
				createdAt: now,
				updatedAt: now,
			});
			const attachmentExtractionId = await ctx.db.insert(
				"messageAttachmentExtractions",
				{
					householdId,
					sourceId,
					messageId,
					providerAttachmentId: "att-1",
					status: "completed",
					createdAt: now,
					updatedAt: now,
				},
			);
			const gmailVerificationId = await ctx.db.insert(
				"gmailForwardingVerifications",
				{
					householdId,
					sourceId,
					messageId,
					status: "link",
					receivedAt: now,
					detectedAt: now,
					parseVersion: 1,
				},
			);
			const inboundEmailSkipId = await ctx.db.insert("inboundEmailSkips", {
				householdId,
				sourceId,
				externalMessageId: "ext-skip-1",
				reason: "billing_blocked",
				receivedAt: now,
				createdAt: now,
			});
			const metaConversionEventId = await ctx.db.insert(
				"metaConversionEvents",
				{
					userId: ownerId,
					eventName: "CompleteRegistration",
					eventId: "evt-meta-1",
					status: "sent",
					attempts: 1,
					createdAt: now,
					updatedAt: now,
				},
			);
			const betaFeedbackId = await ctx.db.insert("betaFeedback", {
				userId: ownerId,
				rating: 5,
				comment: "Love it",
				submittedAt: now,
			});
			const billingCustomerId = await ctx.db.insert("billingCustomers", {
				userId: ownerId,
				revenueCatAppUserId: ownerId,
				createdAt: now,
				updatedAt: now,
			});
			const billingAccessId = await ctx.db.insert("householdBillingAccess", {
				householdId,
				plan: "household",
				status: "trialing",
				source: "revenuecat",
				entitlementActive: true,
				ownerUserId: ownerId,
				revenueCatAppUserId: ownerId,
				lastSyncedAt: now,
				lastKnownGoodActive: true,
				lastKnownGoodAt: now,
			});
			const billingTrialClaimId = await ctx.db.insert("billingTrialClaims", {
				householdId,
				ownerUserId: ownerId,
				revenueCatAppUserId: ownerId,
				state: "started",
				reservedAt: now,
				updatedAt: now,
			});
			const billingManualGrantId = await ctx.db.insert("billingManualGrants", {
				householdId,
				grantedByUserId: ownerId,
				reason: "founder comp",
				createdAt: now,
			});
			const billingWebhookEventId = await ctx.db.insert(
				"billingWebhookEvents",
				{
					eventId: "evt-delete-household",
					type: "INITIAL_PURCHASE",
					appUserId: ownerId,
					receivedAt: now,
					processedAt: now,
				},
			);
			const inviteId = await ctx.db.insert("invites", {
				householdId,
				email: "teammate@example.com",
				token: "invite-token",
				role: "member",
				status: "pending",
				createdBy: ownerId,
				createdAt: now,
				expiresAt: now + 86_400_000,
			});
			const inviteHandoffId = await ctx.db.insert("inviteHandoffs", {
				inviteId,
				handoffId: "handoff-token",
				createdAt: now,
				expiresAt: now + 86_400_000,
			});

			return {
				ownerId,
				memberId,
				householdId,
				sourceId,
				messageId,
				extractionRunId,
				candidateId,
				flagId,
				itemId,
				itemEventId,
				quickCreateRunId,
				householdAiUsageId,
				householdEmailUsageId,
				aiUsageReservationId,
				aiUsageEventId,
				billingMetricEventId,
				billingCostEventId,
				billingMetricsSnapshotId,
				householdImageUsageId,
				attachmentExtractionId,
				gmailVerificationId,
				inboundEmailSkipId,
				metaConversionEventId,
				betaFeedbackId,
				billingCustomerId,
				billingAccessId,
				billingTrialClaimId,
				billingManualGrantId,
				billingWebhookEventId,
				inviteId,
				inviteHandoffId,
			};
		});

		const assistantThreadId = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.mutation(api.assistant.createThread, {});
		const assistantSeeded = await t.run(async (ctx) => {
			const assistantThread = await ctx.db.get(
				assistantThreadId as Id<"assistantThreads">,
			);
			if (!assistantThread) throw new Error("Expected assistant thread");
			const assistantProposalId = await ctx.db.insert("assistantProposals", {
				threadId: assistantThreadId,
				componentThreadId: assistantThread.componentThreadId,
				componentMessageId: "msg-delete-household",
				toolCallId: "tool-delete-household",
				householdId: seeded.householdId,
				actorUserId: seeded.ownerId,
				kind: "updateItem",
				payload: {
					itemId: seeded.itemId,
					fields: { title: "Assistant proposed title" },
				},
				diff: {
					before: { title: "Field trip form" },
					after: { title: "Assistant proposed title" },
				},
				targetItemId: seeded.itemId,
				status: "pending",
				expiresAt: now + 86_400_000,
				createdAt: now,
			});
			const assistantTurnId = await ctx.db.insert("assistantTurns", {
				threadId: assistantThreadId,
				userId: seeded.ownerId,
				householdId: seeded.householdId,
				requestId: "turn-delete-household",
				text: "Here is what I found.",
				messageId: "assistant-msg-household",
				createdAt: now,
			});
			return { assistantThreadId, assistantProposalId, assistantTurnId };
		});

		vi.useFakeTimers();
		await t.mutation(internal.users.beginAccountDeletionFromPreflight, {
			userId: seeded.ownerId,
		});
		await t.finishAllScheduledFunctions(() => {
			vi.runAllTimers();
		});

		await t.run(async (ctx) => {
			expect(await ctx.db.get(seeded.ownerId)).toBeNull();
			expect(await ctx.db.get(seeded.memberId)).not.toBeNull();
			expect(await ctx.db.get(seeded.householdId)).toBeNull();
			expect(await ctx.db.get(seeded.sourceId)).toBeNull();
			expect(await ctx.db.get(seeded.messageId)).toBeNull();
			expect(await ctx.db.get(seeded.extractionRunId)).toBeNull();
			expect(await ctx.db.get(seeded.candidateId)).toBeNull();
			expect(await ctx.db.get(seeded.flagId)).toBeNull();
			expect(await ctx.db.get(seeded.itemId)).toBeNull();
			expect(await ctx.db.get(seeded.itemEventId)).toBeNull();
			expect(await ctx.db.get(seeded.quickCreateRunId)).toBeNull();
			expect(await ctx.db.get(seeded.householdAiUsageId)).toBeNull();
			expect(await ctx.db.get(seeded.householdEmailUsageId)).toBeNull();
			expect(await ctx.db.get(seeded.aiUsageReservationId)).toBeNull();
			expect(await ctx.db.get(seeded.aiUsageEventId)).toBeNull();
			expect(await ctx.db.get(seeded.billingMetricEventId)).toBeNull();
			expect(await ctx.db.get(seeded.billingCostEventId)).toBeNull();
			expect(await ctx.db.get(seeded.billingMetricsSnapshotId)).toBeNull();
			expect(await ctx.db.get(seeded.householdImageUsageId)).toBeNull();
			expect(await ctx.db.get(seeded.attachmentExtractionId)).toBeNull();
			expect(await ctx.db.get(seeded.gmailVerificationId)).toBeNull();
			expect(await ctx.db.get(seeded.inboundEmailSkipId)).toBeNull();
			expect(await ctx.db.get(seeded.metaConversionEventId)).toBeNull();
			expect(await ctx.db.get(seeded.betaFeedbackId)).toBeNull();
			expect(await ctx.db.get(seeded.billingCustomerId)).toBeNull();
			expect(await ctx.db.get(seeded.billingAccessId)).toBeNull();
			expect(await ctx.db.get(seeded.billingTrialClaimId)).toBeNull();
			expect(await ctx.db.get(seeded.billingManualGrantId)).toBeNull();
			expect(await ctx.db.get(seeded.billingWebhookEventId)).toBeNull();
			expect(await ctx.db.get(assistantSeeded.assistantThreadId)).toBeNull();
			expect(await ctx.db.get(assistantSeeded.assistantProposalId)).toBeNull();
			expect(await ctx.db.get(assistantSeeded.assistantTurnId)).toBeNull();
			expect(await ctx.db.get(seeded.inviteId)).toBeNull();
			expect(await ctx.db.get(seeded.inviteHandoffId)).toBeNull();

			const membershipCount = await ctx.db
				.query("householdMembers")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", seeded.householdId),
				)
				.take(10);
			expect(membershipCount).toHaveLength(0);

			const preferences = await ctx.db
				.query("notificationPrefs")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", seeded.householdId),
				)
				.take(10);
			expect(preferences).toHaveLength(0);
		});
	});

	test("removes user-scoped state but keeps shared household data when another owner remains", async () => {
		const t = createTest();
		const now = 1_722_222_222_222;

		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Owner",
				tokenIdentifier: "test|owner",
				createdAt: now,
				updatedAt: now,
			});
			const memberId = await ctx.db.insert("users", {
				name: "Member",
				tokenIdentifier: "test|member",
				createdAt: now,
				updatedAt: now,
			});
			const householdId = await ctx.db.insert("households", {
				name: "Shared Home",
				timezone: "Asia/Singapore",
				createdBy: ownerId,
				createdAt: now,
				updatedAt: now,
			});
			const ownerMembershipId = await ctx.db.insert("householdMembers", {
				householdId,
				userId: ownerId,
				role: "owner",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});
			const memberMembershipId = await ctx.db.insert("householdMembers", {
				householdId,
				userId: memberId,
				role: "member",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});
			const preferenceId = await ctx.db.insert("notificationPrefs", {
				householdId,
				userId: memberId,
				emailEnabled: true,
				pushEnabled: true,
				digestEnabled: false,
				dueSoonEnabled: false,
				changeSummaryEnabled: true,
				createdAt: now,
				updatedAt: now,
			});
			const pushDeviceId = await ctx.db.insert("pushDevices", {
				userId: memberId,
				token: "ExponentPushToken[member]",
				platform: "ios",
				enabled: true,
				lastRegisteredAt: now,
				createdAt: now,
				updatedAt: now,
			});
			const sourceId = await ctx.db.insert("sources", {
				householdId,
				kind: "forwardingEmail",
				status: "active",
				label: "Forwarding Email",
				connectionEmail: "shared@inbox.solenne.test",
				forwardingAddress: "shared@inbox.solenne.test",
				createdAt: now,
				updatedAt: now,
			});

			return {
				ownerId,
				memberId,
				householdId,
				ownerMembershipId,
				memberMembershipId,
				preferenceId,
				pushDeviceId,
				sourceId,
			};
		});

		const assistantThreadId = await t
			.withIdentity(asUserIdentity(seeded.memberId))
			.mutation(api.assistant.createThread, {});
		const assistantSeeded = await t.run(async (ctx) => {
			const assistantThread = await ctx.db.get(
				assistantThreadId as Id<"assistantThreads">,
			);
			if (!assistantThread) throw new Error("Expected assistant thread");
			const assistantProposalId = await ctx.db.insert("assistantProposals", {
				threadId: assistantThreadId,
				componentThreadId: assistantThread.componentThreadId,
				componentMessageId: "msg-delete-user",
				toolCallId: "tool-delete-user",
				householdId: seeded.householdId,
				actorUserId: seeded.memberId,
				kind: "createItems",
				payload: {
					text: "Buy poster board",
					drafts: [],
				},
				diff: {
					after: [],
				},
				status: "pending",
				expiresAt: now + 86_400_000,
				createdAt: now,
			});
			const assistantTurnId = await ctx.db.insert("assistantTurns", {
				threadId: assistantThreadId,
				userId: seeded.memberId,
				householdId: seeded.householdId,
				requestId: "turn-delete-user",
				text: "Here is what I found.",
				messageId: "assistant-msg-user",
				createdAt: now,
			});
			return { assistantThreadId, assistantProposalId, assistantTurnId };
		});

		vi.useFakeTimers();
		await t
			.withIdentity(asUserIdentity(seeded.memberId))
			.mutation(api.users.deleteAccount, {});
		await t.finishAllScheduledFunctions(() => {
			vi.runAllTimers();
		});

		await t.run(async (ctx) => {
			expect(await ctx.db.get(seeded.memberId)).toBeNull();
			expect(await ctx.db.get(seeded.ownerId)).not.toBeNull();
			expect(await ctx.db.get(seeded.householdId)).not.toBeNull();
			expect(await ctx.db.get(seeded.ownerMembershipId)).not.toBeNull();
			expect(await ctx.db.get(seeded.memberMembershipId)).toBeNull();
			expect(await ctx.db.get(seeded.preferenceId)).toBeNull();
			expect(await ctx.db.get(seeded.pushDeviceId)).toBeNull();
			expect(await ctx.db.get(assistantSeeded.assistantThreadId)).toBeNull();
			expect(await ctx.db.get(assistantSeeded.assistantProposalId)).toBeNull();
			expect(await ctx.db.get(assistantSeeded.assistantTurnId)).toBeNull();
			expect(await ctx.db.get(seeded.sourceId)).not.toBeNull();

			const remainingPreferences = await ctx.db
				.query("notificationPrefs")
				.withIndex("by_userId", (q) => q.eq("userId", seeded.memberId))
				.take(10);
			expect(remainingPreferences).toHaveLength(0);
		});
	});

	test("removes Convex Auth records when deleting an account", async () => {
		const t = createTest();
		const now = 1_733_333_333_333;

		const seeded = await t.run(async (ctx) => {
			const userId = await ctx.db.insert("users", {
				name: "Auth User",
				email: "auth@example.com",
				tokenIdentifier: "test|auth-user",
				createdAt: now,
				updatedAt: now,
			});
			const accountId = await ctx.db.insert("authAccounts", {
				userId,
				provider: "password",
				providerAccountId: "auth@example.com",
				secret: "hashed-secret",
			});
			const sessionId = await ctx.db.insert("authSessions", {
				userId,
				expirationTime: now + 86_400_000,
			});
			const refreshTokenId = await ctx.db.insert("authRefreshTokens", {
				sessionId,
				expirationTime: now + 86_400_000,
			});
			const verificationCodeId = await ctx.db.insert("authVerificationCodes", {
				accountId,
				provider: "password",
				code: "verify-code",
				expirationTime: now + 60_000,
			});

			return {
				userId,
				accountId,
				sessionId,
				refreshTokenId,
				verificationCodeId,
			};
		});

		vi.useFakeTimers();
		await t
			.withIdentity(asUserIdentity(seeded.userId))
			.mutation(api.users.deleteAccount, {});
		await t.finishAllScheduledFunctions(() => {
			vi.runAllTimers();
		});

		await t.run(async (ctx) => {
			expect(await ctx.db.get(seeded.userId)).toBeNull();
			expect(await ctx.db.get(seeded.accountId)).toBeNull();
			expect(await ctx.db.get(seeded.sessionId)).toBeNull();
			expect(await ctx.db.get(seeded.refreshTokenId)).toBeNull();
			expect(await ctx.db.get(seeded.verificationCodeId)).toBeNull();
		});
	});

	test("removes password auth accounts before async cleanup continues", async () => {
		const t = createTest();
		const now = 1_733_444_444_444;

		const seeded = await t.run(async (ctx) => {
			const userId = await ctx.db.insert("users", {
				name: "Fast Recreate User",
				email: "recreate@example.com",
				tokenIdentifier: "test|fast-recreate-user",
				createdAt: now,
				updatedAt: now,
			});
			const accountId = await ctx.db.insert("authAccounts", {
				userId,
				provider: "password",
				providerAccountId: "recreate@example.com",
				secret: "hashed-secret",
			});
			const verificationCodeId = await ctx.db.insert("authVerificationCodes", {
				accountId,
				provider: "password",
				code: "verify-code",
				expirationTime: now + 60_000,
			});

			return {
				userId,
				accountId,
				verificationCodeId,
			};
		});

		await t
			.withIdentity(asUserIdentity(seeded.userId))
			.mutation(api.users.deleteAccount, {});

		await t.run(async (ctx) => {
			expect(await ctx.db.get(seeded.accountId)).toBeNull();
			expect(await ctx.db.get(seeded.verificationCodeId)).toBeNull();
			expect(await ctx.db.get(seeded.userId)).not.toBeNull();
		});
	});

	test("continues large household deletions across scheduled batches", async () => {
		const t = createTest();
		const now = 1_744_444_444_444;

		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Large Tenant Owner",
				tokenIdentifier: "test|large-tenant-owner",
				createdAt: now,
				updatedAt: now,
			});
			const householdId = await ctx.db.insert("households", {
				name: "Large Household",
				timezone: "Asia/Singapore",
				createdBy: ownerId,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("householdMembers", {
				householdId,
				userId: ownerId,
				role: "owner",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});
			const sourceId = await ctx.db.insert("sources", {
				householdId,
				kind: "forwardingEmail",
				status: "active",
				label: "Forwarding Email",
				connectionEmail: "archive@inbox.solenne.test",
				forwardingAddress: "archive@inbox.solenne.test",
				createdAt: now,
				updatedAt: now,
			});

			const messageIds = [];
			for (let index = 0; index < 140; index += 1) {
				messageIds.push(
					await ctx.db.insert("messages", {
						householdId,
						sourceId,
						status: "needsReview",
						subject: `School notice ${index}`,
						contentTruncated: false,
						hasAttachments: false,
						attachmentCount: 0,
						receivedAt: now + index,
					}),
				);
			}

			return {
				ownerId,
				householdId,
				sourceId,
				messageIds,
			};
		});

		vi.useFakeTimers();
		await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.mutation(api.users.deleteAccount, {});
		await t.finishAllScheduledFunctions(() => {
			vi.runAllTimers();
		});

		await t.run(async (ctx) => {
			expect(await ctx.db.get(seeded.ownerId)).toBeNull();
			expect(await ctx.db.get(seeded.householdId)).toBeNull();
			expect(await ctx.db.get(seeded.sourceId)).toBeNull();

			for (const messageId of seeded.messageIds) {
				expect(await ctx.db.get(messageId)).toBeNull();
			}
		});
	});
});
