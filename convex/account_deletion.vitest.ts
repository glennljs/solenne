import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

function asUserIdentity(userId: Id<"users">) {
	return {
		subject: `${userId}|test-session`,
		tokenIdentifier: `test|${userId}`,
	};
}

afterEach(() => {
	vi.useRealTimers();
});

describe("users.deleteAccount", () => {
	test("removes solely owned household source and ingestion state", async () => {
		const t = convexTest(schema, modules);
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
				createdBy: ownerId,
				kind: "gmail",
				status: "active",
				label: "owner@gmail.com",
				connectionEmail: "owner@gmail.com",
				externalAccountId: "ext-account-1",
				ingestionMode: "inbox",
				createdAt: now,
				updatedAt: now,
			});
			const gmailAccountId = await ctx.db.insert("gmailAccounts", {
				sourceId,
				householdId,
				connectedByUserId: ownerId,
				googleEmail: "owner@gmail.com",
				encryptedRefreshToken: "token",
				refreshTokenIv: "iv",
				ingestionMode: "inbox",
				status: "active",
				createdAt: now,
				updatedAt: now,
			});
			const oauthStateId = await ctx.db.insert("gmailOAuthStates", {
				stateHash: "oauth-state",
				householdId,
				userId: ownerId,
				expiresAt: now + 60_000,
				createdAt: now,
			});
			const notificationReceiptId = await ctx.db.insert(
				"gmailNotificationReceipts",
				{
					deliveryId: "delivery-1",
					sourceId,
					historyId: "history-1",
					receivedAt: now,
				},
			);
			const syncRunId = await ctx.db.insert("gmailSyncRuns", {
				sourceId,
				runType: "historySync",
				trigger: "test",
				status: "completed",
				startedAt: now,
				finishedAt: now,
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

			return {
				ownerId,
				memberId,
				householdId,
				sourceId,
				gmailAccountId,
				oauthStateId,
				notificationReceiptId,
				syncRunId,
				messageId,
				extractionRunId,
				candidateId,
				flagId,
				itemId,
				itemEventId,
				inviteId,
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
			expect(await ctx.db.get(seeded.memberId)).not.toBeNull();
			expect(await ctx.db.get(seeded.householdId)).toBeNull();
			expect(await ctx.db.get(seeded.sourceId)).toBeNull();
			expect(await ctx.db.get(seeded.gmailAccountId)).toBeNull();
			expect(await ctx.db.get(seeded.oauthStateId)).toBeNull();
			expect(await ctx.db.get(seeded.notificationReceiptId)).toBeNull();
			expect(await ctx.db.get(seeded.syncRunId)).toBeNull();
			expect(await ctx.db.get(seeded.messageId)).toBeNull();
			expect(await ctx.db.get(seeded.extractionRunId)).toBeNull();
			expect(await ctx.db.get(seeded.candidateId)).toBeNull();
			expect(await ctx.db.get(seeded.flagId)).toBeNull();
			expect(await ctx.db.get(seeded.itemId)).toBeNull();
			expect(await ctx.db.get(seeded.itemEventId)).toBeNull();
			expect(await ctx.db.get(seeded.inviteId)).toBeNull();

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

			const reconnectBlocker = await ctx.db
				.query("sources")
				.withIndex("by_kind_and_externalAccountId", (q) =>
					q.eq("kind", "gmail").eq("externalAccountId", "ext-account-1"),
				)
				.unique();
			expect(reconnectBlocker).toBeNull();
		});
	});

	test("removes user-scoped state but keeps shared household data when another owner remains", async () => {
		const t = convexTest(schema, modules);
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
			const oauthStateId = await ctx.db.insert("gmailOAuthStates", {
				stateHash: "member-oauth-state",
				householdId,
				userId: memberId,
				expiresAt: now + 60_000,
				createdAt: now,
			});
			const sourceId = await ctx.db.insert("sources", {
				householdId,
				createdBy: ownerId,
				kind: "gmail",
				status: "active",
				label: "family@gmail.com",
				connectionEmail: "family@gmail.com",
				externalAccountId: "shared-ext-account",
				ingestionMode: "inbox",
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
				oauthStateId,
				sourceId,
			};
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
			expect(await ctx.db.get(seeded.oauthStateId)).toBeNull();
			expect(await ctx.db.get(seeded.sourceId)).not.toBeNull();

			const remainingPreferences = await ctx.db
				.query("notificationPrefs")
				.withIndex("by_userId", (q) => q.eq("userId", seeded.memberId))
				.take(10);
			expect(remainingPreferences).toHaveLength(0);
		});
	});

	test("removes Convex Auth records when deleting an account", async () => {
		const t = convexTest(schema, modules);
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
		const t = convexTest(schema, modules);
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
		const t = convexTest(schema, modules);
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
				createdBy: ownerId,
				kind: "gmail",
				status: "active",
				label: "archive@gmail.com",
				connectionEmail: "archive@gmail.com",
				externalAccountId: "large-household-source",
				ingestionMode: "inbox",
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
