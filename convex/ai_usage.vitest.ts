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

const seedHousehold = async (
	t: ReturnType<typeof convexTest>,
	now: number,
	aiUsageCap: "unlimited" | number = "unlimited",
) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Planner",
			tokenIdentifier: `test|planner-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Home",
			timezone: "Asia/Singapore",
			createdBy: userId,
			aiUsageCap,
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

describe("ai usage meter", () => {
	test("reserves and completes the same op key once", async () => {
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now, 2);
		const opKey = "nlCreate:test-run";

		const first = await t.mutation(internal.ai_usage.reserve, {
			householdId,
			kind: "nlCreate",
			units: 1,
			opKey,
			nowTs: now,
		});
		const second = await t.mutation(internal.ai_usage.reserve, {
			householdId,
			kind: "nlCreate",
			units: 1,
			opKey,
			nowTs: now + 1,
		});
		await t.mutation(internal.ai_usage.complete, {
			opKey,
			nowTs: now + 2,
		});
		await t.mutation(internal.ai_usage.complete, {
			opKey,
			nowTs: now + 3,
		});

		expect(first.reserved).toBe(true);
		expect(second.reserved).toBe(true);

		const usage = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.ai_usage.getHouseholdAiUsage, {
				householdId,
				nowTs: now + 4,
			});

		expect(usage).toMatchObject({
			completedUnits: 1,
			reservedUnits: 0,
			remainingUnits: 1,
		});
	});

	test("keeps email extraction and AI request quotas separate", async () => {
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now, 1);
		await t.run(async (ctx) => {
			await ctx.db.patch(householdId, {
				emailProcessingCap: 1,
				aiUsageCap: 1,
			});
		});

		const emailReservation = await t.mutation(internal.ai_usage.reserve, {
			householdId,
			kind: "emailExtraction",
			units: 1,
			opKey: "email:test-message",
			nowTs: now,
		});
		expect(emailReservation.reserved).toBe(true);
		await t.mutation(internal.ai_usage.complete, {
			opKey: "email:test-message",
			nowTs: now + 1,
		});

		const chatReservation = await t.mutation(internal.ai_usage.reserve, {
			householdId,
			kind: "chatTurn",
			units: 1,
			opKey: "chatTurn:test-thread:test-request",
			nowTs: now + 2,
		});
		expect(chatReservation.reserved).toBe(true);
		await t.mutation(internal.ai_usage.complete, {
			opKey: "chatTurn:test-thread:test-request",
			nowTs: now + 3,
		});

		const emailUsage = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.email_usage.getHouseholdEmailUsage, {
				householdId,
				nowTs: now + 4,
			});
		const aiUsage = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.ai_usage.getHouseholdAiUsage, {
				householdId,
				nowTs: now + 4,
			});

		expect(emailUsage).toMatchObject({
			completedCount: 1,
			reservedCount: 0,
			remainingCount: 0,
		});
		expect(aiUsage).toMatchObject({
			completedUnits: 1,
			reservedUnits: 0,
			remainingUnits: 0,
		});

		const secondEmailReservation = await t.mutation(internal.ai_usage.reserve, {
			householdId,
			kind: "emailExtraction",
			units: 1,
			opKey: "email:test-message-2",
			nowTs: now + 5,
		});
		const secondChatReservation = await t.mutation(internal.ai_usage.reserve, {
			householdId,
			kind: "nlCreate",
			units: 1,
			opKey: "nlCreate:test-run-2",
			nowTs: now + 5,
		});

		expect(secondEmailReservation.reserved).toBe(false);
		expect(secondEmailReservation.meter).toMatchObject({
			completedUnits: 1,
			reservedUnits: 0,
			remainingUnits: 0,
		});
		expect(secondChatReservation.reserved).toBe(false);
		expect(secondChatReservation.meter).toMatchObject({
			completedUnits: 1,
			reservedUnits: 0,
			remainingUnits: 0,
		});

		await t.run(async (ctx) => {
			const usage = await ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId).eq("period", "2026-06"),
				)
				.unique();
			expect(usage).toMatchObject({
				completedUnits: 2,
				reservedUnits: 0,
				emailExtractionCompletedUnits: 1,
				emailExtractionReservedUnits: 0,
				aiRequestCompletedUnits: 1,
				aiRequestReservedUnits: 0,
			});
		});
	});

	test("returns capped without creating a reservation when over cap", async () => {
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { householdId } = await seedHousehold(t, now, 0);

		const result = await t.mutation(internal.ai_usage.reserve, {
			householdId,
			kind: "nlCreate",
			units: 1,
			opKey: "nlCreate:capped",
			nowTs: now,
		});

		expect(result).toMatchObject({
			reserved: false,
			reason: "usage_limit",
			meter: {
				cap: 0,
				completedUnits: 0,
				reservedUnits: 0,
				remainingUnits: 0,
			},
		});

		await t.run(async (ctx) => {
			const reservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) => q.eq("opKey", "nlCreate:capped"))
				.unique();
			expect(reservation).toBeNull();
		});
	});

	test("releases and can re-reserve a failed op key", async () => {
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now, 1);
		const opKey = "nlCreate:retry";

		await t.mutation(internal.ai_usage.reserve, {
			householdId,
			kind: "nlCreate",
			units: 1,
			opKey,
			nowTs: now,
		});
		await t.mutation(internal.ai_usage.release, {
			opKey,
			nowTs: now + 1,
		});
		const retry = await t.mutation(internal.ai_usage.reserve, {
			householdId,
			kind: "nlCreate",
			units: 1,
			opKey,
			nowTs: now + 2,
		});

		expect(retry.reserved).toBe(true);

		const usage = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.ai_usage.getHouseholdAiUsage, {
				householdId,
				nowTs: now + 3,
			});
		expect(usage).toMatchObject({
			completedUnits: 0,
			reservedUnits: 1,
			remainingUnits: 0,
		});
	});
});
