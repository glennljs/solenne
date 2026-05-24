import { register as registerMigrationsComponent } from "@convex-dev/migrations/test";
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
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
				visiblePrimaryDateAt: now + 86_400_000,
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
				visiblePrimaryDateAt: now + 2 * 86_400_000,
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
				visiblePrimaryDateAt: now + 2 * 86_400_000,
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
				visiblePrimaryDateAt: now + 86_400_000,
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
				visiblePrimaryDateAt: Number.MAX_SAFE_INTEGER,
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

	test("applies the limit after globally sorting visible items", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_150_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("items", {
				householdId,
				status: "done",
				actionability: "action",
				type: "deadline",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Earliest done item",
				dueAt: now + 86_400_000,
				primaryDateAt: now + 86_400_000,
				visiblePrimaryDateAt: now + 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("items", {
				householdId,
				status: "waiting",
				actionability: "action",
				type: "form",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Second waiting item",
				dueAt: now + 2 * 86_400_000,
				primaryDateAt: now + 2 * 86_400_000,
				visiblePrimaryDateAt: now + 2 * 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "task",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Later new item",
				dueAt: now + 10 * 86_400_000,
				primaryDateAt: now + 10 * 86_400_000,
				visiblePrimaryDateAt: now + 10 * 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
		});

		const items = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.listByHousehold, {
				householdId,
				limit: 2,
			});

		expect(items.map((item) => item.title)).toEqual([
			"Earliest done item",
			"Second waiting item",
		]);
	});

	test("excludes undated items from broad calendar range queries", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_175_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "event",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Dated item",
				startAt: now + 86_400_000,
				primaryDateAt: now + 86_400_000,
				visiblePrimaryDateAt: now + 86_400_000,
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
				title: "Undated item",
				visiblePrimaryDateAt: Number.MAX_SAFE_INTEGER,
				createdAt: now,
				updatedAt: now,
			});
		});

		const items = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.listByHouseholdAndDateRange, {
				householdId,
				rangeStart: 0,
				rangeEnd: Number.MAX_SAFE_INTEGER,
			});

		expect(items.map((item) => item.title)).toEqual(["Dated item"]);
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
			expect(await ctx.db.get(seeded.startOnlyId)).toMatchObject({
				primaryDateAt: now + 86_400_000,
				visiblePrimaryDateAt: now + 86_400_000,
			});
			expect(await ctx.db.get(seeded.dueOnlyId)).toMatchObject({
				primaryDateAt: now + 2 * 86_400_000,
				visiblePrimaryDateAt: now + 2 * 86_400_000,
			});
			expect(await ctx.db.get(seeded.mixedId)).toMatchObject({
				primaryDateAt: now + 3 * 86_400_000,
				visiblePrimaryDateAt: now + 3 * 86_400_000,
			});
			const undatedItem = await ctx.db.get(seeded.undatedId);
			expect(undatedItem?.primaryDateAt).toBeUndefined();
			expect(undatedItem?.visiblePrimaryDateAt).toBe(Number.MAX_SAFE_INTEGER);
		});
	});

	test("backfills legacy waiting items to active", async () => {
		const t = convexTest(schema, modules);
		registerMigrationsComponent(t);
		const now = 1_712_225_000_000;
		const migrationNow = now + 60_000;
		const { householdId } = await seedHousehold(t, now);

		const seeded = await t.run(async (ctx) => {
			const waitingId = await ctx.db.insert("items", {
				householdId,
				status: "waiting",
				actionability: "action",
				type: "form",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Waiting form",
				dueAt: now + 2 * 86_400_000,
				primaryDateAt: now + 2 * 86_400_000,
				visiblePrimaryDateAt: Number.MAX_SAFE_INTEGER,
				createdAt: now,
				updatedAt: now,
			});
			const activeId = await ctx.db.insert("items", {
				householdId,
				status: "active",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Already active",
				createdAt: now,
				updatedAt: now,
			});
			return { waitingId, activeId };
		});

		vi.useFakeTimers();
		vi.setSystemTime(migrationNow);
		await t.mutation(internal.migrations.runBackfillWaitingItemsToActive, {
			batchSize: 10,
		});
		await t.mutation(internal.migrations.runBackfillWaitingItemsToActive, {
			batchSize: 10,
		});
		vi.useRealTimers();

		await t.run(async (ctx) => {
			expect(await ctx.db.get(seeded.waitingId)).toMatchObject({
				status: "active",
				visiblePrimaryDateAt: now + 2 * 86_400_000,
				updatedAt: migrationNow,
			});
			expect(await ctx.db.get(seeded.activeId)).toMatchObject({
				status: "active",
				updatedAt: now,
			});

			const events = await ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", seeded.waitingId))
				.collect();
			expect(events).toHaveLength(1);
			expect(events[0]).toMatchObject({
				householdId,
				itemId: seeded.waitingId,
				eventType: "statusChanged",
				summary: "Reopened from removed waiting state",
				createdAt: migrationNow,
			});
		});
	});

	test("creates a manual item and records a created event", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_250_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const startAt = now + 86_400_000;
		const endAt = startAt + 3_600_000;

		const { itemId } = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.items.create, {
				householdId,
				title: "  School concert  ",
				summary: "  Bring snacks  ",
				location: "  Auditorium  ",
				type: "event",
				actionability: "fyi",
				allDay: null,
				startAt,
				endAt,
				dueAt: null,
			});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item).toMatchObject({
				householdId,
				status: "new",
				actionability: "fyi",
				type: "event",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "School concert",
				summary: "Bring snacks",
				location: "Auditorium",
				startAt,
				endAt,
				primaryDateAt: startAt,
				visiblePrimaryDateAt: startAt,
			});
			expect(item?.sourceId).toBeUndefined();
			expect(item?.messageId).toBeUndefined();
			expect(item?.ownerUserId).toBeUndefined();
			expect(item?.confidenceScore).toBeUndefined();

			const [event] = await ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
				.take(10);
			expect(event).toMatchObject({
				householdId,
				itemId,
				actorUserId: userId,
				eventType: "created",
				summary: "Created manual item",
			});
		});
	});

	test("allows creating an undated manual item", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_275_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		const { itemId } = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.items.create, {
				householdId,
				title: "Undated note",
				summary: null,
				location: null,
				type: "other",
				actionability: "action",
				allDay: null,
				startAt: null,
				endAt: null,
				dueAt: null,
			});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item).toMatchObject({
				householdId,
				title: "Undated note",
				origin: "manual",
				visiblePrimaryDateAt: Number.MAX_SAFE_INTEGER,
			});
			expect(item?.primaryDateAt).toBeUndefined();
			expect(item?.startAt).toBeUndefined();
			expect(item?.dueAt).toBeUndefined();
		});
	});

	test("updates item dates and recomputes primaryDateAt", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		const itemId = await t.run(async (ctx) => {
			return await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "task",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Permission slip",
				dueAt: now + 86_400_000,
				primaryDateAt: now + 86_400_000,
				visiblePrimaryDateAt: now + 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
		});

		const updatedStartAt = now + 2 * 86_400_000;
		const updatedEndAt = now + 2 * 86_400_000 + 3_600_000;
		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.update, {
			itemId,
			title: "Updated permission slip",
			summary: "Return to homeroom",
			location: "Front office",
			type: "event",
			actionability: "action",
			allDay: null,
			startAt: updatedStartAt,
			endAt: updatedEndAt,
			dueAt: null,
		});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.title).toBe("Updated permission slip");
			expect(item?.summary).toBe("Return to homeroom");
			expect(item?.location).toBe("Front office");
			expect(item?.type).toBe("event");
			expect(item?.startAt).toBe(updatedStartAt);
			expect(item?.endAt).toBe(updatedEndAt);
			expect(item?.dueAt).toBeUndefined();
			expect(item?.primaryDateAt).toBe(updatedStartAt);
			expect(item?.visiblePrimaryDateAt).toBe(updatedStartAt);

			const [event] = await ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
				.take(10);
			expect(event?.eventType).toBe("dueDateChanged");
		});
	});

	test("rejects creating an item with both a start date and a due date", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_325_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		await expect(
			t.withIdentity(asUserIdentity(userId)).mutation(api.items.create, {
				householdId,
				title: "Conflicting timing",
				summary: null,
				location: null,
				type: "event",
				actionability: "action",
				allDay: null,
				startAt: now + 86_400_000,
				endAt: null,
				dueAt: now + 2 * 86_400_000,
			}),
		).rejects.toThrow("Choose either a start date or a due date");
	});

	test("dismissed items are hidden from list and calendar queries", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_400_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const visibleStartAt = now + 86_400_000;
		const dismissedDueAt = now + 2 * 86_400_000;

		const dismissedItemId = await t.run(async (ctx) => {
			await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "event",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Visible concert",
				startAt: visibleStartAt,
				primaryDateAt: visibleStartAt,
				visiblePrimaryDateAt: visibleStartAt,
				createdAt: now,
				updatedAt: now,
			});
			return await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "form",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Dismiss me",
				dueAt: dismissedDueAt,
				primaryDateAt: dismissedDueAt,
				visiblePrimaryDateAt: dismissedDueAt,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.dismiss, {
			itemId: dismissedItemId,
		});

		await t.run(async (ctx) => {
			expect((await ctx.db.get(dismissedItemId))?.visiblePrimaryDateAt).toBe(
				undefined,
			);
		});

		const listItems = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.listByHousehold, {
				householdId,
			});
		const rangeItems = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.listByHouseholdAndDateRange, {
				householdId,
				rangeStart: now,
				rangeEnd: now + 3 * 86_400_000,
			});

		expect(listItems.map((item) => item.title)).toEqual(["Visible concert"]);
		expect(rangeItems.map((item) => item.title)).toEqual(["Visible concert"]);
	});

	test("setStatus marks an item done and records a completed event", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_450_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		const itemId = await t.run(async (ctx) => {
			return await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Permission slip",
				dueAt: now + 86_400_000,
				primaryDateAt: now + 86_400_000,
				visiblePrimaryDateAt: now + 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.setStatus, {
			itemId,
			status: "done",
		});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.status).toBe("done");
			expect(item?.completedAt).toBeTypeOf("number");

			const events = await ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
				.take(10);
			expect(events.map((event) => event.eventType)).toContain("completed");
		});
	});

	test("setStatus reopens a done item and clears completedAt", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_475_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		const itemId = await t.run(async (ctx) => {
			return await ctx.db.insert("items", {
				householdId,
				status: "done",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Already done",
				completedAt: now - 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.setStatus, {
			itemId,
			status: "active",
		});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.status).toBe("active");
			expect(item?.completedAt).toBeUndefined();

			const events = await ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
				.take(10);
			expect(events.map((event) => event.eventType)).toContain("reopened");
		});
	});

	test("setStatus treats deprecated waiting requests as active", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_500_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		const itemId = await t.run(async (ctx) => {
			return await ctx.db.insert("items", {
				householdId,
				status: "active",
				actionability: "action",
				type: "form",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Permission slip",
				dueAt: now + 86_400_000,
				primaryDateAt: now + 86_400_000,
				visiblePrimaryDateAt: now + 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.setStatus, {
			itemId,
			status: "waiting",
		});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.status).toBe("active");

			const events = await ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
				.take(10);
			expect(events).toHaveLength(0);
		});
	});

	test("setStatus refuses to change a dismissed item", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_525_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		const itemId = await t.run(async (ctx) => {
			return await ctx.db.insert("items", {
				householdId,
				status: "dismissed",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Gone",
				createdAt: now,
				updatedAt: now,
			});
		});

		await expect(
			t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.items.setStatus, { itemId, status: "active" }),
		).rejects.toThrow("Cannot change status of a dismissed item");
	});

	test("assign updates ownerUserId and records an assigned event", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_550_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		const itemId = await t.run(async (ctx) => {
			return await ctx.db.insert("items", {
				householdId,
				status: "active",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Pack snacks",
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.assign, {
			itemId,
			ownerUserId: userId,
		});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.ownerUserId).toBe(userId);

			const events = await ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
				.take(10);
			expect(events.map((event) => event.eventType)).toContain("assigned");
		});

		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.assign, {
			itemId,
			ownerUserId: null,
		});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.ownerUserId).toBeUndefined();
		});
	});
});
