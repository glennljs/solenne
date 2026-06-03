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
