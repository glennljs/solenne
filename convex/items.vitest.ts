import { register as registerMigrationsComponent } from "@convex-dev/migrations/test";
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

const seedHousehold = async (t: ReturnType<typeof convexTest>, now: number) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Planner",
			tokenIdentifier: `test|planner-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Home",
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
		return { userId, householdId };
	});

describe("items date semantics", () => {
	test("returns start-only and due-only items in calendar range queries", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_000_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const rangeStart = now;
		const rangeEnd = now + 3 * 86_400_000;

		await t.run(async (ctx) => {
			await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "event",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "School concert",
				startAt: now + 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "form",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Permission slip",
				dueAt: now + 2 * 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
		});

		const items = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.listByHouseholdAndDateRange, {
				householdId,
				rangeStart,
				rangeEnd,
			});

		expect(items.map((item) => item.title)).toEqual([
			"School concert",
			"Permission slip",
		]);
		expect(items.map((item) => item.calendarAt)).toEqual([
			now + 86_400_000,
			now + 2 * 86_400_000,
		]);
		expect(items.map((item) => item.calendarTimeKind)).toEqual([
			"start",
			"due",
		]);
	});

	test("sorts household items by primary date and keeps undated items last", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_100_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "task",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Due later",
				dueAt: now + 2 * 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "event",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Starts first",
				startAt: now + 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "other",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Undated note",
				createdAt: now,
				updatedAt: now,
			});
		});

		const items = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.listByHousehold, {
				householdId,
			});

		expect(items.map((item) => item.title)).toEqual([
			"Starts first",
			"Due later",
			"Undated note",
		]);
		expect(items.map((item) => item.primaryDateAt)).toEqual([
			now + 86_400_000,
			now + 2 * 86_400_000,
			undefined,
		]);
	});

	test("backfills primaryDateAt for existing item records", async () => {
		const t = convexTest(schema, modules);
		registerMigrationsComponent(t);
		const now = 1_712_200_000_000;
		const { householdId } = await seedHousehold(t, now);

		const seeded = await t.run(async (ctx) => {
			const startOnlyId = await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "event",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Start only",
				startAt: now + 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			const dueOnlyId = await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "deadline",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Due only",
				dueAt: now + 2 * 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			const mixedId = await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "event",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Mixed dates",
				startAt: now + 3 * 86_400_000,
				dueAt: now + 4 * 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			const undatedId = await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "other",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Undated",
				createdAt: now,
				updatedAt: now,
			});
			return { startOnlyId, dueOnlyId, mixedId, undatedId };
		});

		await t.mutation(internal.migrations.runBackfillItemPrimaryDateAt, {
			batchSize: 10,
		});

		await t.run(async (ctx) => {
			expect((await ctx.db.get(seeded.startOnlyId))?.primaryDateAt).toBe(
				now + 86_400_000,
			);
			expect((await ctx.db.get(seeded.dueOnlyId))?.primaryDateAt).toBe(
				now + 2 * 86_400_000,
			);
			expect((await ctx.db.get(seeded.mixedId))?.primaryDateAt).toBe(
				now + 3 * 86_400_000,
			);
			expect((await ctx.db.get(seeded.undatedId))?.primaryDateAt).toBe(
				undefined,
			);
		});
	});
});
