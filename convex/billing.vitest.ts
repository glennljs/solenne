import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { ensureForwardingSourceForHousehold } from "./forwarding";
import schema from "./schema";

const TRIAL_RESERVATION_TTL_MS = 30 * 60 * 1000;

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

afterEach(() => {
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});

async function seedHousehold(args: { withMember?: boolean } = {}) {
	const t = convexTest(schema, modules);
	const now = 1_712_700_000_000;
	const seeded = await t.run(async (ctx) => {
		const ownerId = await ctx.db.insert("users", {
			name: "Alex Owner",
			email: "alex@example.com",
			tokenIdentifier: "test|billing-owner",
			createdAt: now,
			updatedAt: now,
		});
		const memberId = await ctx.db.insert("users", {
			name: "Morgan Member",
			email: "morgan@example.com",
			tokenIdentifier: "test|billing-member",
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Oak House",
			timezone: "Asia/Singapore",
			createdBy: ownerId,
			createdAt: now,
			updatedAt: now,
		});
		await ctx.db.insert("householdMembers", {
			householdId,
			userId: ownerId,
			userName: "Alex Owner",
			userEmail: "alex@example.com",
			role: "owner",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});
		if (args.withMember) {
			await ctx.db.insert("householdMembers", {
				householdId,
				userId: memberId,
				userName: "Morgan Member",
				userEmail: "morgan@example.com",
				role: "member",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});
		}
		return { ownerId, memberId, householdId, now };
	});
	return { t, seeded };
}

async function seedSecondOwnedHousehold(
	t: ReturnType<typeof convexTest>,
	ownerId: Id<"users">,
	now: number,
) {
	return await t.run(async (ctx) => {
		const householdId = await ctx.db.insert("households", {
			name: "Second House",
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
		return householdId;
	});
}

function revenueCatSubscriber(args: {
	expiresDate: string;
	periodType?: "trial" | "normal";
	managementUrl?: string;
	productIdentifier?: string;
	billingIssueDetectedAt?: string | null;
	gracePeriodExpiresDate?: string | null;
	refundedAt?: string | null;
	unsubscribeDetectedAt?: string | null;
	store?: string;
	storeTransactionId?: string | number;
	isSandbox?: boolean;
	ownershipType?: string;
}) {
	const productIdentifier =
		args.productIdentifier ?? "life.solenne.household.monthly";
	const subscription: Record<string, unknown> = {
		expires_date: args.expiresDate,
		period_type: args.periodType ?? "normal",
		billing_issues_detected_at: args.billingIssueDetectedAt ?? null,
		grace_period_expires_date: args.gracePeriodExpiresDate ?? null,
		refunded_at: args.refundedAt ?? null,
		unsubscribe_detected_at: args.unsubscribeDetectedAt ?? null,
	};
	if (args.store) subscription.store = args.store;
	if (args.storeTransactionId !== undefined) {
		subscription.store_transaction_id = args.storeTransactionId;
	}
	if (args.isSandbox !== undefined) subscription.is_sandbox = args.isSandbox;
	if (args.ownershipType) subscription.ownership_type = args.ownershipType;
	return {
		request_date: "2026-06-18T00:00:00Z",
		subscriber: {
			entitlements: {
				household: {
					expires_date: args.expiresDate,
					product_identifier: productIdentifier,
					purchase_date: "2026-06-18T00:00:00Z",
				},
			},
			management_url: args.managementUrl ?? "https://pay.example.test/manage",
			subscriptions: {
				[productIdentifier]: subscription,
			},
		},
	};
}

describe("billing access", () => {
	test("defaults to no entitlement but still honors existing household cap overrides", async () => {
		const { t, seeded } = await seedHousehold();
		await t.run(async (ctx) => {
			await ctx.db.patch(seeded.householdId, {
				emailProcessingCap: "unlimited",
				imageProcessingCap: 7,
				aiUsageCap: 11,
			});
		});

		const access = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing.getAccess, {
				householdId: seeded.householdId,
				nowTs: seeded.now,
			});

		expect(access).toMatchObject({
			plan: "none",
			status: "none",
			entitlementActive: false,
			caps: { email: "unlimited", image: 7, ai: 11 },
			canIngestEmail: false,
			canProcessLlm: false,
			canWritePlanning: true,
		});
	});

	test("unmirrored households use plan caps once billing enforcement is enabled", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("ENFORCE_BILLING", "true");

		const access = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing.getAccess, {
				householdId: seeded.householdId,
				nowTs: seeded.now,
			});

		expect(access).toMatchObject({
			plan: "none",
			status: "none",
			entitlementActive: false,
			caps: { email: 0, image: 0, ai: 0 },
			canIngestEmail: false,
			canProcessLlm: false,
			canWritePlanning: false,
			writeBlockReason: "trial_not_started",
		});

		const reservation = await t.mutation(internal.ai_usage.reserve, {
			householdId: seeded.householdId,
			kind: "chatTurn",
			units: 1,
			opKey: "chatTurn:unmirrored-enforced",
			nowTs: seeded.now,
		});
		expect(reservation.reserved).toBe(false);
		expect(reservation.reason).toBe("trial_not_started");
		expect(reservation.meter.cap).toBe(0);
	});

	test("classifies an ended trial separately from an inactive subscription", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("ENFORCE_BILLING", "true");
		await t.run(async (ctx) => {
			await ctx.db.insert("householdBillingAccess", {
				householdId: seeded.householdId,
				plan: "none",
				status: "expired",
				source: "revenuecat",
				entitlementActive: false,
				trialEndsAt: seeded.now - 1,
				currentPeriodEnd: seeded.now - 1,
				lastSyncedAt: seeded.now,
				lastKnownGoodActive: false,
			});
		});

		const access = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing.getAccess, {
				householdId: seeded.householdId,
				nowTs: seeded.now,
			});

		expect(access).toMatchObject({
			canWritePlanning: false,
			writeBlockReason: "trial_ended",
		});
	});

	test("members can read billing access but cannot prepare purchase", async () => {
		const { t, seeded } = await seedHousehold({ withMember: true });
		const memberSession = t.withIdentity(asUserIdentity(seeded.memberId));

		const access = await memberSession.query(api.billing.getAccess, {
			householdId: seeded.householdId,
			nowTs: seeded.now,
		});
		expect(access).toMatchObject({
			plan: "none",
			status: "none",
			entitlementActive: false,
		});

		await expect(
			memberSession.mutation(api.billing.preparePurchase, {
				householdId: seeded.householdId,
				nowTs: seeded.now,
			}),
		).rejects.toThrow("Owner access required");
	});

	test("clearLegacyUnlimitedCaps drops auto-set unlimited overrides but keeps numeric ones", async () => {
		const { t, seeded } = await seedHousehold();
		await t.run(async (ctx) => {
			await ctx.db.patch(seeded.householdId, {
				emailProcessingCap: "unlimited",
				imageProcessingCap: 7,
				aiUsageCap: "unlimited",
			});
		});

		const result = await t.mutation(
			internal.billing.clearLegacyUnlimitedCaps,
			{},
		);
		expect(result).toEqual({ scanned: 1, cleared: 1 });

		await t.run(async (ctx) => {
			const household = await ctx.db.get(seeded.householdId);
			expect(household?.emailProcessingCap).toBeUndefined();
			expect(household?.aiUsageCap).toBeUndefined();
			expect(household?.imageProcessingCap).toBe(7);
		});

		// Under enforcement the cleared buckets now fall to plan-config while the
		// deliberate numeric override survives.
		vi.stubEnv("ENFORCE_BILLING", "true");
		await t.run(async (ctx) => {
			await ctx.db.insert("householdBillingAccess", {
				householdId: seeded.householdId,
				plan: "household",
				status: "active",
				source: "revenuecat",
				entitlementActive: true,
				currentPeriodEnd: seeded.now + 60_000,
				lastSyncedAt: seeded.now,
				lastKnownGoodActive: true,
				lastKnownGoodAt: seeded.now,
			});
		});
		const access = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing.getAccess, {
				householdId: seeded.householdId,
				nowTs: seeded.now,
			});
		if (!access) throw new Error("expected billing access");
		expect(access.caps).toEqual({ email: 250, image: 7, ai: 250 });
	});

	test("manual comp grants open all gates", async () => {
		const { t, seeded } = await seedHousehold();

		await t.mutation(internal.billing.grantComp, {
			householdId: seeded.householdId,
			reason: "existing household",
			nowTs: seeded.now,
		});

		const access = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing.getAccess, {
				householdId: seeded.householdId,
				nowTs: seeded.now,
			});
		expect(access).toMatchObject({
			plan: "comp",
			status: "active",
			entitlementActive: true,
			caps: { email: "unlimited", image: "unlimited", ai: "unlimited" },
			canIngestEmail: true,
			canProcessLlm: true,
		});
	});

	test("billing states distinguish paid write access from read-only grace", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("ENFORCE_BILLING", "true");
		await t.run(async (ctx) => {
			await ctx.db.insert("householdBillingAccess", {
				householdId: seeded.householdId,
				plan: "household",
				status: "in_grace",
				source: "revenuecat",
				entitlementActive: true,
				currentPeriodEnd: seeded.now + 60_000,
				lastSyncedAt: seeded.now,
				lastKnownGoodActive: true,
				lastKnownGoodAt: seeded.now,
			});
		});

		const access = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing.getAccess, {
				householdId: seeded.householdId,
				nowTs: seeded.now,
			});

		expect(access).toMatchObject({
			plan: "household",
			status: "in_grace",
			entitlementActive: true,
			caps: { email: 250, image: 75, ai: 250 },
			canIngestEmail: false,
			canProcessLlm: false,
		});
	});

	test("fails open only for recent provider failures with last-known-good access", async () => {
		const { t, seeded } = await seedHousehold();
		await t.run(async (ctx) => {
			await ctx.db.insert("householdBillingAccess", {
				householdId: seeded.householdId,
				plan: "household",
				status: "active",
				source: "revenuecat",
				entitlementActive: true,
				currentPeriodEnd: seeded.now - 60_000,
				lastSyncedAt: seeded.now - 2 * 60 * 60 * 1000,
				lastKnownGoodActive: true,
				lastKnownGoodAt: seeded.now - 60 * 60 * 1000,
				lastProviderSyncFailedAt: seeded.now - 30_000,
			});
		});

		const failOpen = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing.getAccess, {
				householdId: seeded.householdId,
				nowTs: seeded.now,
			});
		const failClosed = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing.getAccess, {
				householdId: seeded.householdId,
				nowTs: seeded.now + 4 * 24 * 60 * 60 * 1000,
			});

		if (!failOpen || !failClosed) throw new Error("expected billing access");
		expect(failOpen.entitlementActive).toBe(true);
		expect(failOpen.canIngestEmail).toBe(true);
		expect(failClosed.entitlementActive).toBe(false);
		expect(failClosed.canIngestEmail).toBe(false);
	});

	test("honors a fresh provider-active sync across a renewal timestamp lag", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("ENFORCE_BILLING", "true");
		await t.run(async (ctx) => {
			await ctx.db.insert("householdBillingAccess", {
				householdId: seeded.householdId,
				plan: "household",
				status: "active",
				source: "revenuecat",
				entitlementActive: true,
				currentPeriodEnd: seeded.now - 60_000,
				lastSyncedAt: seeded.now - 30_000,
				lastKnownGoodActive: true,
				lastKnownGoodAt: seeded.now - 30_000,
			});
		});

		const freshLagAccess = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing.getAccess, {
				householdId: seeded.householdId,
				nowTs: seeded.now,
			});
		const staleLagAccess = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing.getAccess, {
				householdId: seeded.householdId,
				nowTs: seeded.now + 11 * 60_000,
			});

		expect(freshLagAccess).toMatchObject({
			plan: "household",
			status: "active",
			entitlementActive: true,
			canIngestEmail: true,
		});
		expect(staleLagAccess).toMatchObject({
			plan: "none",
			status: "expired",
			entitlementActive: false,
			canIngestEmail: false,
		});
	});

	test("expired and canceled rows close all gates without fail-open", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("ENFORCE_BILLING", "true");
		for (const status of ["expired", "canceled"] as const) {
			await t.run(async (ctx) => {
				const existing = await ctx.db
					.query("householdBillingAccess")
					.withIndex("by_householdId", (q) =>
						q.eq("householdId", seeded.householdId),
					)
					.unique();
				if (existing) await ctx.db.delete(existing._id);
				await ctx.db.insert("householdBillingAccess", {
					householdId: seeded.householdId,
					plan: "none",
					status,
					source: "revenuecat",
					entitlementActive: false,
					currentPeriodEnd: seeded.now - 60_000,
					lastSyncedAt: seeded.now,
					lastKnownGoodActive: false,
				});
			});

			const access = await t
				.withIdentity(asUserIdentity(seeded.ownerId))
				.query(api.billing.getAccess, {
					householdId: seeded.householdId,
					nowTs: seeded.now,
				});

			expect(access).toMatchObject({
				status,
				entitlementActive: false,
				caps: { email: 0, image: 0, ai: 0 },
				canIngestEmail: false,
				canProcessLlm: false,
			});
		}
	});
});

describe("billing purchase prep and sync", () => {
	test("preparePurchase is owner-only and reserves a trial claim", async () => {
		const { t, seeded } = await seedHousehold({ withMember: true });

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.memberId))
				.mutation(api.billing.preparePurchase, {
					householdId: seeded.householdId,
					nowTs: seeded.now,
				}),
		).rejects.toThrow("Owner access required");

		const prepared = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.mutation(api.billing.preparePurchase, {
				householdId: seeded.householdId,
				nowTs: seeded.now,
			});
		expect(prepared).toEqual({
			appUserId: seeded.ownerId,
			offeringId: "default",
		});
		await t.run(async (ctx) => {
			const claim = await ctx.db
				.query("billingTrialClaims")
				.withIndex("by_ownerUserId", (q) => q.eq("ownerUserId", seeded.ownerId))
				.unique();
			expect(claim).toMatchObject({
				householdId: seeded.householdId,
				revenueCatAppUserId: seeded.ownerId,
				state: "reserved",
			});
		});
	});

	test("the same owner cannot reserve a second household trial", async () => {
		const { t, seeded } = await seedHousehold();
		const secondHouseholdId = await seedSecondOwnedHousehold(
			t,
			seeded.ownerId,
			seeded.now,
		);
		const authed = t.withIdentity(asUserIdentity(seeded.ownerId));

		await authed.mutation(api.billing.preparePurchase, {
			householdId: seeded.householdId,
			nowTs: seeded.now,
		});
		await expect(
			authed.mutation(api.billing.preparePurchase, {
				householdId: secondHouseholdId,
				nowTs: seeded.now + 1,
			}),
		).rejects.toThrow("A trial has already been claimed");
	});

	test("dark purchase prep keeps legacy caps while enforcement is off", async () => {
		const { t, seeded } = await seedHousehold();
		const authed = t.withIdentity(asUserIdentity(seeded.ownerId));

		await authed.mutation(api.billing.preparePurchase, {
			householdId: seeded.householdId,
			nowTs: seeded.now,
		});

		const access = await authed.query(api.billing.getAccess, {
			householdId: seeded.householdId,
			nowTs: seeded.now,
		});
		expect(access).toMatchObject({
			plan: "none",
			status: "none",
			caps: {
				email: "unlimited",
				image: "unlimited",
				ai: "unlimited",
			},
		});
	});

	test("abandoned reservations expire without permanently blocking retries", async () => {
		const { t, seeded } = await seedHousehold();
		const authed = t.withIdentity(asUserIdentity(seeded.ownerId));

		await authed.mutation(api.billing.preparePurchase, {
			householdId: seeded.householdId,
			nowTs: seeded.now,
		});

		// Re-attempting after the reservation TTL must succeed without leaving
		// stale rows that look like consumed trials.
		const afterTtl = seeded.now + TRIAL_RESERVATION_TTL_MS + 1;
		const reprepared = await authed.mutation(api.billing.preparePurchase, {
			householdId: seeded.householdId,
			nowTs: afterTtl,
		});
		expect(reprepared).toEqual({
			appUserId: seeded.ownerId,
			offeringId: "default",
		});

		const afterSecondTtl = afterTtl + TRIAL_RESERVATION_TTL_MS + 1;
		const thirdAttempt = await authed.mutation(api.billing.preparePurchase, {
			householdId: seeded.householdId,
			nowTs: afterSecondTtl,
		});
		expect(thirdAttempt).toEqual({
			appUserId: seeded.ownerId,
			offeringId: "default",
		});

		await t.run(async (ctx) => {
			const claims = await ctx.db
				.query("billingTrialClaims")
				.withIndex("by_ownerUserId", (q) => q.eq("ownerUserId", seeded.ownerId))
				.collect();
			const states = claims.map((claim) => claim.state).sort();
			expect(states).toEqual(["reserved"]);
		});
	});

	test("a lapsed owner can re-subscribe on the same household", async () => {
		const { t, seeded } = await seedHousehold();
		const authed = t.withIdentity(asUserIdentity(seeded.ownerId));

		// First trial: reserve, then let it lapse to expired via provider sync.
		await authed.mutation(api.billing.preparePurchase, {
			householdId: seeded.householdId,
			nowTs: seeded.now,
		});
		await t.mutation(internal.billing.applyRevenueCatSync, {
			appUserId: seeded.ownerId,
			state: {
				plan: "none",
				status: "expired",
				entitlementActive: false,
			},
			syncedAt: seeded.now + 1,
		});
		await t.run(async (ctx) => {
			const claim = await ctx.db
				.query("billingTrialClaims")
				.withIndex("by_ownerUserId", (q) => q.eq("ownerUserId", seeded.ownerId))
				.unique();
			expect(claim?.state).toBe("expired");
		});

		// Re-subscribing on the same household must succeed (no trial block) and
		// must not mint a second trial reservation — the store decides eligibility.
		const reprepared = await authed.mutation(api.billing.preparePurchase, {
			householdId: seeded.householdId,
			nowTs: seeded.now + 2,
		});
		expect(reprepared).toEqual({
			appUserId: seeded.ownerId,
			offeringId: "default",
		});
		await t.run(async (ctx) => {
			const claims = await ctx.db
				.query("billingTrialClaims")
				.withIndex("by_ownerUserId", (q) => q.eq("ownerUserId", seeded.ownerId))
				.collect();
			expect(claims.map((claim) => claim.state).sort()).toEqual(["expired"]);
		});
	});

	test("sync records consumption when the reservation was swept before the trial started", async () => {
		const { t, seeded } = await seedHousehold();
		const secondHouseholdId = await seedSecondOwnedHousehold(
			t,
			seeded.ownerId,
			seeded.now,
		);

		// Simulate an abandoned-then-swept reservation: a prepared mapping exists
		// but no surviving trial claim.
		await t.run(async (ctx) => {
			await ctx.db.insert("billingCustomers", {
				userId: seeded.ownerId,
				revenueCatAppUserId: seeded.ownerId,
				createdAt: seeded.now,
				updatedAt: seeded.now,
			});
		});

		await t.mutation(internal.billing.applyRevenueCatSync, {
			appUserId: seeded.ownerId,
			state: {
				plan: "household",
				status: "trialing",
				entitlementActive: true,
				trialEndsAt: seeded.now + 14 * 24 * 60 * 60 * 1000,
				currentPeriodEnd: seeded.now + 14 * 24 * 60 * 60 * 1000,
				willRenew: true,
			},
			syncedAt: seeded.now,
		});

		await t.run(async (ctx) => {
			const claim = await ctx.db
				.query("billingTrialClaims")
				.withIndex("by_ownerUserId", (q) => q.eq("ownerUserId", seeded.ownerId))
				.unique();
			expect(claim).toMatchObject({
				householdId: seeded.householdId,
				state: "started",
			});
		});

		// The recorded consumption must still block a second-household trial.
		await expect(
			t
				.withIdentity(asUserIdentity(seeded.ownerId))
				.mutation(api.billing.preparePurchase, {
					householdId: secondHouseholdId,
					nowTs: seeded.now + 1,
				}),
		).rejects.toThrow("A trial has already been claimed");
	});

	test("syncCurrentUserBillingState fetches RevenueCat and advances the mirror", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("REVENUECAT_SECRET_API_KEY", "rc-secret");
		const expiresDate = "2099-07-01T00:00:00Z";
		const fetchMock = vi.fn(async () => {
			return new Response(
				JSON.stringify(
					revenueCatSubscriber({
						expiresDate,
						periodType: "trial",
					}),
				),
				{ status: 200 },
			);
		});
		vi.stubGlobal("fetch", fetchMock);

		const authed = t.withIdentity(asUserIdentity(seeded.ownerId));
		await authed.mutation(api.billing.preparePurchase, {
			householdId: seeded.householdId,
			nowTs: seeded.now,
		});
		const access = await authed.action(
			api.billing.syncCurrentUserBillingState,
			{
				householdId: seeded.householdId,
			},
		);

		expect(fetchMock).toHaveBeenCalledWith(
			`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(
				seeded.ownerId,
			)}`,
			expect.objectContaining({
				headers: expect.objectContaining({
					Authorization: "Bearer rc-secret",
				}),
			}),
		);
		expect(access).toMatchObject({
			plan: "household",
			status: "trialing",
			entitlementActive: true,
			trialEndsAt: Date.parse(expiresDate),
			canIngestEmail: true,
		});
		await t.run(async (ctx) => {
			const claim = await ctx.db
				.query("billingTrialClaims")
				.withIndex("by_ownerUserId", (q) => q.eq("ownerUserId", seeded.ownerId))
				.unique();
			expect(claim?.state).toBe("started");
		});
	});

	test("restore sync creates the billing customer mapping without preparing a trial", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("REVENUECAT_SECRET_API_KEY", "rc-secret");
		const expiresDate = "2099-07-01T00:00:00Z";
		const fetchMock = vi.fn(async () => {
			return new Response(
				JSON.stringify(
					revenueCatSubscriber({
						expiresDate,
						periodType: "normal",
						store: "app_store",
						storeTransactionId: 1000000652379790,
						isSandbox: true,
						ownershipType: "PURCHASED",
					}),
				),
				{ status: 200 },
			);
		});
		vi.stubGlobal("fetch", fetchMock);

		const authed = t.withIdentity(asUserIdentity(seeded.ownerId));
		const access = await authed.action(
			api.billing.syncCurrentUserRestoredBillingState,
			{
				householdId: seeded.householdId,
			},
		);

		expect(fetchMock).toHaveBeenCalledWith(
			`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(
				seeded.ownerId,
			)}`,
			expect.objectContaining({
				headers: expect.objectContaining({
					Authorization: "Bearer rc-secret",
				}),
			}),
		);
		expect(access).toMatchObject({
			plan: "household",
			status: "active",
			entitlementActive: true,
			currentPeriodEnd: Date.parse(expiresDate),
			billingPeriod: "monthly",
			canIngestEmail: true,
		});
		await t.run(async (ctx) => {
			const customer = await ctx.db
				.query("billingCustomers")
				.withIndex("by_userId", (q) => q.eq("userId", seeded.ownerId))
				.unique();
			expect(customer?.revenueCatAppUserId).toBe(seeded.ownerId);

			const accessRow = await ctx.db
				.query("householdBillingAccess")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", seeded.householdId),
				)
				.unique();
			expect(accessRow?.revenueCatAppUserId).toBe(seeded.ownerId);
			const providerPurchase = await ctx.db
				.query("billingProviderPurchases")
				.withIndex("by_providerPurchaseKey", (q) =>
					q.eq("providerPurchaseKey", "app_store:1000000652379790"),
				)
				.unique();
			expect(providerPurchase).toMatchObject({
				householdId: seeded.householdId,
				ownerUserId: seeded.ownerId,
				revenueCatAppUserId: seeded.ownerId,
				store: "app_store",
				storeTransactionId: "1000000652379790",
				productIdentifier: "life.solenne.household.monthly",
				isSandbox: true,
				ownershipType: "PURCHASED",
				status: "active",
				entitlementActive: true,
			});

			const claims = await ctx.db
				.query("billingTrialClaims")
				.withIndex("by_ownerUserId", (q) => q.eq("ownerUserId", seeded.ownerId))
				.take(10);
			expect(claims.map((claim) => claim.state)).toEqual(["converted"]);
		});
	});

	test("restore sync blocks an App Store purchase linked to another household", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("REVENUECAT_SECRET_API_KEY", "rc-secret");
		const expiresDate = "2099-07-01T00:00:00Z";
		const fetchMock = vi.fn(async () => {
			return new Response(
				JSON.stringify(
					revenueCatSubscriber({
						expiresDate,
						periodType: "normal",
						store: "app_store",
						storeTransactionId: 1000000000001234,
					}),
				),
				{ status: 200 },
			);
		});
		vi.stubGlobal("fetch", fetchMock);

		await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.action(api.billing.syncCurrentUserRestoredBillingState, {
				householdId: seeded.householdId,
			});

		const second = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Blake Owner",
				email: "blake@example.com",
				tokenIdentifier: "test|billing-owner-2",
				createdAt: seeded.now,
				updatedAt: seeded.now,
			});
			const householdId = await ctx.db.insert("households", {
				name: "Pine House",
				timezone: "Asia/Singapore",
				createdBy: ownerId,
				createdAt: seeded.now,
				updatedAt: seeded.now,
			});
			await ctx.db.insert("householdMembers", {
				householdId,
				userId: ownerId,
				userName: "Blake Owner",
				userEmail: "blake@example.com",
				role: "owner",
				status: "active",
				createdAt: seeded.now,
				joinedAt: seeded.now,
			});
			return { ownerId, householdId };
		});

		await expect(
			t
				.withIdentity(asUserIdentity(second.ownerId))
				.action(api.billing.syncCurrentUserRestoredBillingState, {
					householdId: second.householdId,
				}),
		).rejects.toThrow("linked to another Solenne account");

		await t.run(async (ctx) => {
			const firstAccess = await ctx.db
				.query("householdBillingAccess")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", seeded.householdId),
				)
				.unique();
			expect(firstAccess).toMatchObject({
				householdId: seeded.householdId,
				revenueCatAppUserId: seeded.ownerId,
				entitlementActive: true,
			});
			const secondAccess = await ctx.db
				.query("householdBillingAccess")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", second.householdId),
				)
				.unique();
			expect(secondAccess).toBeNull();
			const conflictEvents = await ctx.db
				.query("billingMetricEvents")
				.withIndex("by_householdId_and_name", (q) =>
					q
						.eq("householdId", second.householdId)
						.eq("name", "restore_conflict_detected"),
				)
				.take(10);
			expect(conflictEvents).toHaveLength(1);
			const syncFailures = await ctx.db
				.query("billingMetricEvents")
				.withIndex("by_householdId_and_name", (q) =>
					q
						.eq("householdId", second.householdId)
						.eq("name", "billing_sync_failed"),
				)
				.take(10);
			expect(syncFailures).toHaveLength(0);
		});
	});

	test("restore sync does not link an active App Store purchase without a provider key", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("REVENUECAT_SECRET_API_KEY", "rc-secret");
		const expiresDate = "2099-07-01T00:00:00Z";
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => {
				return new Response(
					JSON.stringify(
						revenueCatSubscriber({
							expiresDate,
							periodType: "normal",
							store: "app_store",
						}),
					),
					{ status: 200 },
				);
			}),
		);

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.ownerId))
				.action(api.billing.syncCurrentUserRestoredBillingState, {
					householdId: seeded.householdId,
				}),
		).rejects.toThrow("linked to another Solenne account");

		await t.run(async (ctx) => {
			const accessRow = await ctx.db
				.query("householdBillingAccess")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", seeded.householdId),
				)
				.unique();
			expect(accessRow).toBeNull();
		});
	});

	test("classifies an annual subscription as billingPeriod annual", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("REVENUECAT_SECRET_API_KEY", "rc-secret");
		const expiresDate = "2099-07-01T00:00:00Z";
		const fetchMock = vi.fn(
			async () =>
				new Response(
					JSON.stringify(
						revenueCatSubscriber({
							expiresDate,
							periodType: "normal",
							productIdentifier: "life.solenne.household.annual",
						}),
					),
					{ status: 200 },
				),
		);
		vi.stubGlobal("fetch", fetchMock);

		const authed = t.withIdentity(asUserIdentity(seeded.ownerId));
		const access = await authed.action(
			api.billing.syncCurrentUserRestoredBillingState,
			{ householdId: seeded.householdId },
		);

		expect(access).toMatchObject({
			plan: "household",
			status: "active",
			entitlementActive: true,
			billingPeriod: "annual",
		});
	});

	test("maps a Stripe billing retry to read-only grace and records recovery", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("ENFORCE_BILLING", "true");
		vi.stubEnv("REVENUECAT_SECRET_API_KEY", "rc-secret");
		const expiresDate = "2099-07-01T00:00:00Z";
		let providerPayload = revenueCatSubscriber({
			expiresDate,
			periodType: "normal",
			billingIssueDetectedAt: "2026-06-25T00:00:00Z",
			// RevenueCat sends CANCELLATION alongside BILLING_ISSUE for a
			// billing error. Stripe retry periods still keep access until the
			// provider expiration date even though this field is populated.
			unsubscribeDetectedAt: "2026-06-25T00:00:00Z",
		});
		const fetchMock = vi.fn(
			async () =>
				new Response(JSON.stringify(providerPayload), { status: 200 }),
		);
		vi.stubGlobal("fetch", fetchMock);

		const authed = t.withIdentity(asUserIdentity(seeded.ownerId));
		const graceAccess = await authed.action(
			api.billing.syncCurrentUserRestoredBillingState,
			{ householdId: seeded.householdId },
		);

		expect(graceAccess).toMatchObject({
			plan: "household",
			status: "in_grace",
			entitlementActive: true,
			willRenew: false,
			canIngestEmail: false,
			canProcessLlm: false,
		});
		await t.run(async (ctx) => {
			const lapseEvents = await ctx.db
				.query("billingMetricEvents")
				.withIndex("by_householdId_and_name", (q) =>
					q
						.eq("householdId", seeded.householdId)
						.eq("name", "subscription_lapsed"),
				)
				.take(10);
			expect(lapseEvents).toHaveLength(1);
		});

		providerPayload = revenueCatSubscriber({
			expiresDate,
			periodType: "normal",
		});
		const recoveredAccess = await authed.action(
			api.billing.syncCurrentUserBillingState,
			{ householdId: seeded.householdId },
		);

		expect(recoveredAccess).toMatchObject({
			plan: "household",
			status: "active",
			entitlementActive: true,
			willRenew: true,
			canIngestEmail: true,
			canProcessLlm: true,
		});
		await t.run(async (ctx) => {
			const recoveryEvents = await ctx.db
				.query("billingMetricEvents")
				.withIndex("by_householdId_and_name", (q) =>
					q
						.eq("householdId", seeded.householdId)
						.eq("name", "billing_recovered"),
				)
				.take(10);
			expect(recoveryEvents).toHaveLength(1);
		});
	});

	test("restore without active purchases does not link the selected household", async () => {
		const { t, seeded } = await seedHousehold();
		const secondHouseholdId = await seedSecondOwnedHousehold(
			t,
			seeded.ownerId,
			seeded.now,
		);
		vi.stubEnv("REVENUECAT_SECRET_API_KEY", "rc-secret");
		const fetchMock = vi.fn(async () => {
			return new Response(
				JSON.stringify({
					subscriber: {
						entitlements: {},
						subscriptions: {},
					},
				}),
				{ status: 200 },
			);
		});
		vi.stubGlobal("fetch", fetchMock);

		const authed = t.withIdentity(asUserIdentity(seeded.ownerId));
		const access = await authed.action(
			api.billing.syncCurrentUserRestoredBillingState,
			{
				householdId: seeded.householdId,
			},
		);

		expect(access).toMatchObject({
			plan: "none",
			status: "none",
			entitlementActive: false,
		});
		await t.run(async (ctx) => {
			const accessRow = await ctx.db
				.query("householdBillingAccess")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", seeded.householdId),
				)
				.unique();
			expect(accessRow).toBeNull();
		});

		const prepared = await authed.mutation(api.billing.preparePurchase, {
			householdId: secondHouseholdId,
			nowTs: seeded.now + 1,
		});

		expect(prepared).toEqual({
			appUserId: seeded.ownerId,
			offeringId: "default",
		});
	});
});

describe("billing webhook and dark enforcement", () => {
	test("webhook event receipts are idempotent", async () => {
		const { t, seeded } = await seedHousehold();

		const first = await t.mutation(internal.billing.recordWebhookEventReceipt, {
			eventId: "event-1",
			type: "INITIAL_PURCHASE",
			appUserId: seeded.ownerId,
			receivedAt: seeded.now,
		});
		const second = await t.mutation(
			internal.billing.recordWebhookEventReceipt,
			{
				eventId: "event-1",
				type: "INITIAL_PURCHASE",
				appUserId: seeded.ownerId,
				receivedAt: seeded.now + 1,
			},
		);

		expect(first.duplicate).toBe(false);
		expect(first.processed).toBe(false);
		expect(second.duplicate).toBe(true);
		expect(second.processed).toBe(false);

		await t.mutation(internal.billing.markWebhookEventProcessed, {
			eventId: "event-1",
			processedAt: seeded.now + 2,
		});
		const third = await t.mutation(internal.billing.recordWebhookEventReceipt, {
			eventId: "event-1",
			type: "INITIAL_PURCHASE",
			appUserId: seeded.ownerId,
			receivedAt: seeded.now + 3,
		});
		expect(third).toEqual({ duplicate: true, processed: true });
	});

	test("records subscription refunds from RevenueCat cancellation reasons", async () => {
		const { t, seeded } = await seedHousehold();
		await t.run(async (ctx) => {
			await ctx.db.insert("householdBillingAccess", {
				householdId: seeded.householdId,
				ownerUserId: seeded.ownerId,
				revenueCatAppUserId: seeded.ownerId,
				plan: "household",
				status: "active",
				source: "revenuecat",
				entitlementActive: true,
				currentPeriodEnd: seeded.now + 60_000,
				lastSyncedAt: seeded.now,
				lastKnownGoodActive: true,
				lastKnownGoodAt: seeded.now,
			});
		});

		const first = await t.mutation(internal.billing.recordWebhookEventReceipt, {
			eventId: "refund-event-1",
			type: "CANCELLATION",
			appUserId: seeded.ownerId,
			receivedAt: seeded.now + 1,
		});
		await t.mutation(internal.billing.markWebhookEventProcessed, {
			eventId: "refund-event-1",
			processedAt: seeded.now + 2,
		});
		const duplicate = await t.mutation(
			internal.billing.recordWebhookEventReceipt,
			{
				eventId: "refund-event-1",
				type: "CANCELLATION",
				appUserId: seeded.ownerId,
				cancelReason: "CUSTOMER_SUPPORT",
				receivedAt: seeded.now + 3,
			},
		);

		expect(first).toEqual({ duplicate: false, processed: false });
		expect(duplicate).toEqual({ duplicate: true, processed: true });
		await t.run(async (ctx) => {
			const webhook = await ctx.db
				.query("billingWebhookEvents")
				.withIndex("by_eventId", (q) => q.eq("eventId", "refund-event-1"))
				.unique();
			expect(webhook).toMatchObject({
				type: "CANCELLATION",
				cancelReason: "CUSTOMER_SUPPORT",
			});
			const metrics = await ctx.db
				.query("billingMetricEvents")
				.withIndex("by_householdId_and_name", (q) =>
					q.eq("householdId", seeded.householdId).eq("name", "refund_recorded"),
				)
				.take(10);
			expect(metrics).toHaveLength(1);
			expect(metrics[0]).toMatchObject({
				source: "revenuecat",
				revenueCatAppUserId: seeded.ownerId,
				metadata: {
					revenueCatEventType: "CANCELLATION",
					revenueCatCancelReason: "CUSTOMER_SUPPORT",
				},
			});
		});
	});

	test("forwarding activation creates an address before billing access exists", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("ENFORCE_BILLING", "true");

		const result = await t.run(async (ctx) =>
			ensureForwardingSourceForHousehold(ctx, {
				householdId: seeded.householdId,
				householdName: "Oak House",
			}),
		);
		expect(result.forwardingAddress).toMatch(
			/^oak-house-[a-z0-9]{6}@inbox\.solenne\.life$/,
		);
		expect(result.created).toBe(true);
		await t.run(async (ctx) => {
			const source = await ctx.db.get(result.sourceId);
			expect(source).toMatchObject({
				householdId: seeded.householdId,
				kind: "forwardingEmail",
				status: "active",
				connectionEmail: result.forwardingAddress,
				forwardingAddress: result.forwardingAddress,
			});
		});

		await t.mutation(internal.billing.grantComp, {
			householdId: seeded.householdId,
			reason: "existing household",
			nowTs: seeded.now,
		});

		const existing = await t.run(async (ctx) =>
			ensureForwardingSourceForHousehold(ctx, {
				householdId: seeded.householdId,
				householdName: "Oak House",
			}),
		);
		expect(existing).toEqual({
			sourceId: result.sourceId,
			forwardingAddress: result.forwardingAddress,
			created: false,
		});
	});

	test("inbound in read-only mode stores the email as withheld but does not process it", async () => {
		const { t, seeded } = await seedHousehold();
		vi.stubEnv("ENFORCE_BILLING", "true");
		// The body IS fetched now so we can store it; only extraction is skipped.
		const fetchMock = vi.fn(async () => ({
			ok: true,
			text: async () => "",
			json: async () => ({
				object: "email",
				id: "resend-email-1",
				from: "Parent <parent@example.com>",
				to: ["oak@inbox.solenne.test"],
				subject: "School lunch",
				text: "Lunch is at noon on Friday.",
				created_at: new Date(seeded.now).toISOString(),
			}),
		}));
		vi.stubGlobal("fetch", fetchMock);
		const sourceId = await t.run(async (ctx) => {
			return await ctx.db.insert("sources", {
				householdId: seeded.householdId,
				kind: "forwardingEmail",
				status: "active",
				forwardingAddress: "oak@inbox.solenne.test",
				createdAt: seeded.now,
				updatedAt: seeded.now,
			});
		});

		const result = await t.action(
			internal.resend_actions.processInboundEmailEvent,
			{
				event: {
					type: "email.received",
					data: {
						email_id: "resend-email-1",
						to: ["oak@inbox.solenne.test"],
						subject: "School lunch",
					},
				},
			},
		);

		expect(result.status).toBe("withheld");
		expect(fetchMock).toHaveBeenCalled();
		await t.run(async (ctx) => {
			const messages = await ctx.db
				.query("messages")
				.withIndex("by_sourceId_and_externalMessageId", (q) =>
					q.eq("sourceId", sourceId).eq("externalMessageId", "resend-email-1"),
				)
				.take(10);
			expect(messages).toHaveLength(1);
			expect(messages[0]).toMatchObject({
				status: "withheld",
				subject: "School lunch",
			});
			expect(messages[0]?.normalizedText).toContain("Lunch is at noon");
			// Extraction must not have been scheduled for a withheld message.
			const runs = await ctx.db
				.query("messageExtractionRuns")
				.withIndex("by_messageId", (q) => q.eq("messageId", messages[0]._id))
				.take(10);
			expect(runs).toHaveLength(0);
		});
	});

	test("subscribing reingests withheld emails", async () => {
		const { t, seeded } = await seedHousehold();
		const sourceId = await t.run(async (ctx) => {
			return await ctx.db.insert("sources", {
				householdId: seeded.householdId,
				kind: "forwardingEmail",
				status: "active",
				forwardingAddress: "oak2@inbox.solenne.test",
				createdAt: seeded.now,
				updatedAt: seeded.now,
			});
		});
		const messageId = await t.run(async (ctx) => {
			return await ctx.db.insert("messages", {
				householdId: seeded.householdId,
				sourceId,
				status: "withheld",
				subject: "Held email",
				externalMessageId: "held-1",
				contentTruncated: false,
				attachmentDescriptors: [],
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: seeded.now,
			});
		});

		await t.mutation(internal.ingestion.reingestWithheldForHousehold, {
			householdId: seeded.householdId,
		});

		await t.run(async (ctx) => {
			const message = await ctx.db.get(messageId);
			// Flipped off "withheld" so the standard pipeline can process it.
			expect(message?.status).not.toBe("withheld");
		});
	});
});

describe("stripe billing portal", () => {
	test("getPortalContext returns the owner email and cached Stripe customer id", async () => {
		const { t, seeded } = await seedHousehold();
		await t.run(async (ctx) => {
			await ctx.db.insert("householdBillingAccess", {
				householdId: seeded.householdId,
				plan: "household",
				status: "active",
				source: "revenuecat",
				entitlementActive: true,
				ownerUserId: seeded.ownerId,
				revenueCatAppUserId: seeded.ownerId,
				currentPeriodEnd: seeded.now + 60_000,
				stripeCustomerId: "cus_cached123",
				lastSyncedAt: seeded.now,
				lastKnownGoodActive: true,
				lastKnownGoodAt: seeded.now,
			});
		});

		const context = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(internal.billing.getPortalContext, {
				householdId: seeded.householdId,
			});

		expect(context).toEqual({
			householdId: seeded.householdId,
			ownerEmail: "alex@example.com",
			stripeCustomerId: "cus_cached123",
		});
	});

	test("getPortalContext rejects non-owners", async () => {
		const { t, seeded } = await seedHousehold({ withMember: true });
		await expect(
			t
				.withIdentity(asUserIdentity(seeded.memberId))
				.query(internal.billing.getPortalContext, {
					householdId: seeded.householdId,
				}),
		).rejects.toThrow("Owner access required");
	});

	test("setStripeCustomerId caches the customer id onto the access row", async () => {
		const { t, seeded } = await seedHousehold();
		await t.run(async (ctx) => {
			await ctx.db.insert("householdBillingAccess", {
				householdId: seeded.householdId,
				plan: "household",
				status: "active",
				source: "revenuecat",
				entitlementActive: true,
				ownerUserId: seeded.ownerId,
				lastSyncedAt: seeded.now,
				lastKnownGoodActive: true,
				lastKnownGoodAt: seeded.now,
			});
		});

		await t.mutation(internal.billing.setStripeCustomerId, {
			householdId: seeded.householdId,
			stripeCustomerId: "cus_resolved456",
		});

		await t.run(async (ctx) => {
			const row = await ctx.db
				.query("householdBillingAccess")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", seeded.householdId),
				)
				.unique();
			expect(row?.stripeCustomerId).toBe("cus_resolved456");
		});
	});

	test("createBillingPortalSession returns null when Stripe is not configured", async () => {
		const { t, seeded } = await seedHousehold();
		const result = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.action(api.billing_portal.createBillingPortalSession, {
				householdId: seeded.householdId,
			});
		expect(result).toEqual({ portalUrl: null });
	});
});
