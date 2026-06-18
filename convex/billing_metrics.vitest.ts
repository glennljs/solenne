import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

async function seedActiveHousehold() {
	const t = convexTest(schema, modules);
	const now = 1_718_496_000_000;
	const seeded = await t.run(async (ctx) => {
		const ownerId = await ctx.db.insert("users", {
			name: "Alex Owner",
			email: "alex@example.com",
			tokenIdentifier: "test|metrics-owner",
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
		await ctx.db.insert("householdBillingAccess", {
			householdId,
			plan: "household",
			status: "active",
			source: "revenuecat",
			entitlementActive: true,
			ownerUserId: ownerId,
			revenueCatAppUserId: ownerId,
			currentPeriodEnd: now + 30 * 24 * 60 * 60 * 1000,
			lastSyncedAt: now,
			lastKnownGoodActive: true,
			lastKnownGoodAt: now,
		});
		await ctx.db.insert("householdAiUsage", {
			householdId,
			period: "2024-06",
			completedUnits: 4,
			reservedUnits: 0,
			emailExtractionCompletedUnits: 2,
			emailExtractionReservedUnits: 0,
			aiRequestCompletedUnits: 2,
			aiRequestReservedUnits: 0,
			createdAt: now,
			updatedAt: now,
		});
		await ctx.db.insert("householdImageUsage", {
			householdId,
			period: "2024-06",
			completedCount: 1,
			reservedCount: 0,
			createdAt: now,
			updatedAt: now,
		});
		return { ownerId, householdId, now };
	});
	return { t, seeded };
}

describe("billing metrics", () => {
	test("dedupes first milestones and provider costs while refreshing snapshot", async () => {
		const { t, seeded } = await seedActiveHousehold();

		const firstMilestone = await t.mutation(
			internal.billing_metrics.recordActivationMilestone,
			{
				householdId: seeded.householdId,
				name: "first_useful_email_processed",
				createdAt: seeded.now,
			},
		);
		const duplicateMilestone = await t.mutation(
			internal.billing_metrics.recordActivationMilestone,
			{
				householdId: seeded.householdId,
				name: "first_useful_email_processed",
				createdAt: seeded.now + 1,
			},
		);
		expect(firstMilestone.inserted).toBe(true);
		expect(duplicateMilestone.inserted).toBe(false);

		const firstCost = await t.mutation(
			internal.billing_metrics.recordProviderCost,
			{
				householdId: seeded.householdId,
				feature: "email_extraction",
				provider: "openrouter",
				model: "openai/gpt-4.1-mini",
				totalCostUsd: 0.12,
				idempotencyKey: "email_extraction:run-1",
				createdAt: seeded.now,
			},
		);
		const duplicateCost = await t.mutation(
			internal.billing_metrics.recordProviderCost,
			{
				householdId: seeded.householdId,
				feature: "email_extraction",
				provider: "openrouter",
				model: "openai/gpt-4.1-mini",
				totalCostUsd: 0.12,
				idempotencyKey: "email_extraction:run-1",
				createdAt: seeded.now,
			},
		);
		expect(firstCost.inserted).toBe(true);
		expect(duplicateCost.inserted).toBe(false);

		const snapshot = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.billing_metrics.getHouseholdSnapshot, {
				householdId: seeded.householdId,
				period: "2024-06",
				nowTs: seeded.now,
			});

		expect(snapshot).toMatchObject({
			period: "2024-06",
			status: "active",
			emailProcessedCount: 2,
			imageProcessedCount: 1,
			aiRequestCount: 2,
			providerCostUsd: 0.12,
			estimatedMonthlyRevenueUsd: 9,
			estimatedGrossMarginUsd: 8.88,
			firstUsefulEmailProcessedAt: seeded.now,
		});
	});
});
