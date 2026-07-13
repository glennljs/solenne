import { register as registerMigrationsComponent } from "@convex-dev/migrations/test";
import { getBillingWriteBlockReasonFromError } from "@solenne/constants";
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

const addHouseholdMember = async (
	t: ReturnType<typeof convexTest>,
	args: {
		householdId: Id<"households">;
		now: number;
		name: string;
		email: string;
	},
) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: args.name,
			email: args.email,
			tokenIdentifier: `test|items-${args.email}-${args.now}`,
			createdAt: args.now,
			updatedAt: args.now,
		});
		await ctx.db.insert("householdMembers", {
			householdId: args.householdId,
			userId,
			userName: args.name,
			userEmail: args.email,
			role: "member",
			status: "active",
			createdAt: args.now,
			joinedAt: args.now,
		});
		return userId;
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
				status: "active",
				actionability: "action",
				type: "form",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Second active item",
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
			"Second active item",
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

	test("backfills household AI cap and item createdVia labels", async () => {
		const t = convexTest(schema, modules);
		registerMigrationsComponent(t);
		const now = 1_712_225_000_000;
		const { householdId } = await seedHousehold(t, now);

		const seeded = await t.run(async (ctx) => {
			await ctx.db.patch(householdId, { emailProcessingCap: 7 });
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
				status: "processed",
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now,
			});
			const manualItemId = await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Manual item",
				createdAt: now,
				updatedAt: now,
			});
			const emailItemId = await ctx.db.insert("items", {
				householdId,
				sourceId,
				messageId,
				status: "new",
				actionability: "action",
				type: "form",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Email item",
				createdAt: now,
				updatedAt: now,
			});
			const unlabelledAiItemId = await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "other",
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: "Unlabelled AI item",
				createdAt: now,
				updatedAt: now,
			});
			return { manualItemId, emailItemId, unlabelledAiItemId };
		});

		await t.mutation(internal.migrations.runBackfillHouseholdAiUsageCap, {
			batchSize: 10,
		});
		await t.mutation(internal.migrations.runBackfillItemCreatedVia, {
			batchSize: 10,
		});

		await t.run(async (ctx) => {
			const household = await ctx.db.get(householdId);
			expect(household?.aiUsageCap).toBe(7);
			expect((await ctx.db.get(seeded.manualItemId))?.createdVia).toBe(
				"manual",
			);
			expect((await ctx.db.get(seeded.emailItemId))?.createdVia).toBe(
				"emailExtraction",
			);
			expect(
				(await ctx.db.get(seeded.unlabelledAiItemId))?.createdVia,
			).toBeUndefined();
		});
	});

	test("backfills unified AI usage from legacy email usage state", async () => {
		const t = convexTest(schema, modules);
		registerMigrationsComponent(t);
		const now = Date.parse("2026-05-13T00:00:00Z");
		const { householdId } = await seedHousehold(t, now);

		const seeded = await t.run(async (ctx) => {
			const sourceId = await ctx.db.insert("sources", {
				householdId,
				kind: "manual",
				status: "active",
				createdAt: now,
				updatedAt: now,
			});
			const countedMessageId = await ctx.db.insert("messages", {
				householdId,
				sourceId,
				status: "processed",
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now,
				usagePeriod: "2026-05",
				usageReservedAt: now,
				usageCountedAt: now + 1_000,
			});
			const reservedMessageId = await ctx.db.insert("messages", {
				householdId,
				sourceId,
				status: "received",
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now + 2_000,
				usagePeriod: "2026-05",
				usageReservedAt: now + 2_000,
			});
			await ctx.db.insert("householdEmailUsage", {
				householdId,
				period: "2026-05",
				completedCount: 2,
				reservedCount: 1,
				createdAt: now,
				updatedAt: now + 2_000,
			});
			return { countedMessageId, reservedMessageId };
		});

		await t.mutation(
			internal.migrations.runBackfillHouseholdAiUsageFromEmailUsage,
			{
				batchSize: 10,
			},
		);
		await t.mutation(internal.migrations.runBackfillEmailAiUsageReservations, {
			batchSize: 10,
		});
		await t.mutation(internal.migrations.runBackfillEmailAiUsageReservations, {
			batchSize: 10,
		});

		await t.run(async (ctx) => {
			const usage = await ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId).eq("period", "2026-05"),
				)
				.unique();
			expect(usage).toMatchObject({
				completedUnits: 2,
				reservedUnits: 1,
			});

			const countedReservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) =>
					q.eq("opKey", `email:${seeded.countedMessageId}`),
				)
				.unique();
			expect(countedReservation).toMatchObject({
				householdId,
				period: "2026-05",
				kind: "emailExtraction",
				units: 1,
				status: "counted",
				reservedAt: now,
				countedAt: now + 1_000,
			});

			const reservedReservation = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_opKey", (q) =>
					q.eq("opKey", `email:${seeded.reservedMessageId}`),
				)
				.unique();
			expect(reservedReservation).toMatchObject({
				householdId,
				period: "2026-05",
				kind: "emailExtraction",
				units: 1,
				status: "reserved",
				reservedAt: now + 2_000,
			});

			const reservations = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId).eq("period", "2026-05"),
				)
				.take(10);
			expect(reservations).toHaveLength(2);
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
			expect(item?.ownerUserId).toBe(userId);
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

	test("rejects manual planning writes when billing enforcement is active", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_255_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		vi.stubEnv("ENFORCE_BILLING", "true");
		try {
			let thrown: unknown;
			try {
				await t
					.withIdentity(asUserIdentity(userId))
					.mutation(api.items.create, {
						householdId,
						title: "Blocked task",
						type: "task",
						actionability: "action",
						summary: null,
						location: null,
						allDay: null,
						startAt: null,
						endAt: null,
						dueAt: null,
					});
			} catch (error) {
				thrown = error;
			}
			expect(getBillingWriteBlockReasonFromError(thrown)).toBe(
				"trial_not_started",
			);
		} finally {
			vi.unstubAllEnvs();
		}
	});

	test("keeps explicit unassigned manual creates unassigned in a solo household", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_251_000_000;
		const { userId, householdId } = await seedHousehold(t, now);

		const { itemId } = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.items.create, {
				householdId,
				title: "Inbox cleanup",
				summary: null,
				location: null,
				type: "task",
				actionability: "action",
				ownerUserId: null,
				allDay: null,
				startAt: null,
				endAt: null,
				dueAt: null,
				allowUnassigned: true,
			});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.ownerUserId).toBeUndefined();
		});
	});

	test("leaves ownerless manual creates unassigned in multi-member households", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_252_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		await addHouseholdMember(t, {
			householdId,
			now,
			name: "Jordan Lee",
			email: "jordan@example.com",
		});

		const { itemId } = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.items.create, {
				householdId,
				title: "Inbox cleanup",
				summary: null,
				location: null,
				type: "task",
				actionability: "action",
				allDay: null,
				startAt: null,
				endAt: null,
				dueAt: null,
			});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.ownerUserId).toBeUndefined();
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

	test("creates a natural-language item with AI origin and channel metadata", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_285_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const dueAt = Date.parse("2026-06-05T00:00:00+08:00");

		const { itemId } = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.items.createFromAssistant, {
				householdId,
				title: "Pay school fees",
				summary: null,
				location: null,
				type: "payment",
				actionability: "action",
				ownerUserId: userId,
				allDay: true,
				startAt: null,
				endAt: null,
				dueAt,
				confidenceScore: 0.92,
				requiresReview: true,
				ambiguousTimingText: "Friday",
				evidenceText: "pay school fees Friday",
			});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item).toMatchObject({
				householdId,
				ownerUserId: userId,
				status: "new",
				actionability: "action",
				type: "payment",
				origin: "ai",
				createdVia: "nlQuickCreate",
				changeState: "none",
				needsReview: false,
				title: "Pay school fees",
				dueAt,
				primaryDateAt: dueAt,
				visiblePrimaryDateAt: dueAt,
				confidenceScore: 0.92,
				evidenceText: "pay school fees Friday",
			});

			const [event] = await ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
				.take(1);
			expect(event).toMatchObject({
				householdId,
				itemId,
				actorUserId: userId,
				eventType: "created",
				summary: "Created from natural language",
				data: {
					createdVia: "nlQuickCreate",
					requiresReview: "true",
					ambiguousTimingText: "Friday",
				},
			});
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

	test("restore returns a dismissed item to the inbox and records a reopened event", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_425_000_000;
		const dueAt = now + 86_400_000;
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
				title: "Fat-fingered dismiss",
				dueAt,
				primaryDateAt: dueAt,
				visiblePrimaryDateAt: dueAt,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.dismiss, {
			itemId,
		});
		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.restore, {
			itemId,
			status: "new",
		});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.status).toBe("new");
			expect(item?.visiblePrimaryDateAt).toBe(dueAt);

			const events = await ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
				.take(10);
			expect(events.map((event) => event.eventType)).toContain("reopened");
		});

		const listItems = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.listByHousehold, { householdId });
		expect(listItems.map((item) => item.title)).toEqual([
			"Fat-fingered dismiss",
		]);
	});

	test("restore refuses items that are not dismissed", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_430_000_000;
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
				title: "Still open",
				createdAt: now,
				updatedAt: now,
			});
		});

		await expect(
			t.withIdentity(asUserIdentity(userId)).mutation(api.items.restore, {
				itemId,
			}),
		).rejects.toThrow("Only dismissed items can be restored");
	});

	test("restore rejects users outside the household", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_435_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const outsider = await seedHousehold(t, now + 1);

		const itemId = await t.run(async (ctx) => {
			return await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Private item",
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.dismiss, {
			itemId,
		});

		await expect(
			t
				.withIdentity(asUserIdentity(outsider.userId))
				.mutation(api.items.restore, { itemId }),
		).rejects.toThrow("Not a member of this household");
	});

	test("searchByTitle matches household items and excludes dismissed ones", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_405_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const other = await seedHousehold(t, now + 1);

		await t.run(async (ctx) => {
			const base = {
				actionability: "action" as const,
				type: "task" as const,
				origin: "manual" as const,
				changeState: "none" as const,
				needsReview: false,
				createdAt: now,
				updatedAt: now,
			};
			await ctx.db.insert("items", {
				...base,
				householdId,
				status: "new",
				title: "Swim kit for Tuesday",
			});
			await ctx.db.insert("items", {
				...base,
				householdId,
				status: "dismissed",
				title: "Swim gala volunteers",
			});
			await ctx.db.insert("items", {
				...base,
				householdId,
				status: "new",
				title: "Library books",
			});
			await ctx.db.insert("items", {
				...base,
				householdId: other.householdId,
				status: "new",
				title: "Swim lesson invoice",
			});
		});

		const results = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.searchByTitle, { householdId, text: "swim" });
		expect(results.map((item) => item.title)).toEqual(["Swim kit for Tuesday"]);

		const emptyResults = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.searchByTitle, { householdId, text: "   " });
		expect(emptyResults).toEqual([]);
	});

	test("snooze moves an undated task to tomorrow in the household timezone", async () => {
		const t = convexTest(schema, modules);
		// 2024-04-06T13:20:00Z = 2024-04-06 21:20 in Asia/Singapore (UTC+8)
		const now = 1_712_409_600_000;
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
				title: "Undated chore",
				visiblePrimaryDateAt: Number.MAX_SAFE_INTEGER,
				createdAt: now,
				updatedAt: now,
			});
		});

		vi.useFakeTimers();
		vi.setSystemTime(now);
		try {
			const result = await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.items.snooze, { itemId, preset: "tomorrow" });

			// Start of 2024-04-07 in Asia/Singapore = 2024-04-06T16:00:00Z
			const expectedDueAt = 1_712_419_200_000;
			expect(result.snoozedUntil).toBe(expectedDueAt);
			expect(result.previousDueAt).toBe(null);

			await t.run(async (ctx) => {
				const item = await ctx.db.get(itemId);
				expect(item?.dueAt).toBe(expectedDueAt);
				expect(item?.allDay).toBe(true);
				expect(item?.primaryDateAt).toBe(expectedDueAt);
				expect(item?.visiblePrimaryDateAt).toBe(expectedDueAt);

				const events = await ctx.db
					.query("itemEvents")
					.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
					.take(10);
				expect(events.map((event) => event.eventType)).toContain("snoozed");
			});
		} finally {
			vi.useRealTimers();
		}
	});

	test("snooze keeps the local time of day for timed due dates", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_409_600_000;
		const dueAt = now + 3_600_000;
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
				title: "Timed task",
				dueAt,
				primaryDateAt: dueAt,
				visiblePrimaryDateAt: dueAt,
				createdAt: now,
				updatedAt: now,
			});
		});

		vi.useFakeTimers();
		vi.setSystemTime(now);
		try {
			const result = await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.items.snooze, { itemId, preset: "nextWeek" });

			// Asia/Singapore has a fixed UTC offset, so keeping the local time of
			// day across a 7-day jump is exactly +7 * 24h.
			expect(result.snoozedUntil).toBe(dueAt + 7 * 86_400_000);

			await t.run(async (ctx) => {
				const item = await ctx.db.get(itemId);
				expect(item?.dueAt).toBe(dueAt + 7 * 86_400_000);
				expect(item?.allDay).toBe(false);
				expect(item?.primaryDateAt).toBe(dueAt + 7 * 86_400_000);
				expect(item?.visiblePrimaryDateAt).toBe(dueAt + 7 * 86_400_000);
			});
		} finally {
			vi.useRealTimers();
		}
	});

	test("snooze undo restores the exact prior undated state", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_409_600_000;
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
				title: "Snoozed then undone",
				visiblePrimaryDateAt: Number.MAX_SAFE_INTEGER,
				createdAt: now,
				updatedAt: now,
			});
		});

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.items.snooze, { itemId, preset: "tomorrow" });
		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.snooze, {
			itemId,
			dueAt: result.previousDueAt,
			allDay: result.previousAllDay,
		});

		await t.run(async (ctx) => {
			const item = await ctx.db.get(itemId);
			expect(item?.dueAt).toBeUndefined();
			expect(item?.allDay).toBeUndefined();
			expect(item?.primaryDateAt).toBeUndefined();
			expect(item?.visiblePrimaryDateAt).toBe(Number.MAX_SAFE_INTEGER);
		});

		const listItems = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.listByHousehold, { householdId });
		expect(listItems.map((item) => item.title)).toEqual([
			"Snoozed then undone",
		]);
	});

	test("snooze refuses events, closed items, and ambiguous args", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_409_600_000;
		const { userId, householdId } = await seedHousehold(t, now);

		const [eventItemId, doneItemId, openItemId] = await t.run(async (ctx) => {
			const base = {
				householdId,
				actionability: "action" as const,
				origin: "manual" as const,
				changeState: "none" as const,
				needsReview: false,
				createdAt: now,
				updatedAt: now,
			};
			return [
				await ctx.db.insert("items", {
					...base,
					status: "new",
					type: "event",
					title: "Swimming",
					startAt: now + 86_400_000,
					primaryDateAt: now + 86_400_000,
					visiblePrimaryDateAt: now + 86_400_000,
				}),
				await ctx.db.insert("items", {
					...base,
					status: "done",
					type: "task",
					title: "Done task",
					completedAt: now,
				}),
				await ctx.db.insert("items", {
					...base,
					status: "new",
					type: "task",
					title: "Open task",
				}),
			];
		});

		const identity = t.withIdentity(asUserIdentity(userId));
		await expect(
			identity.mutation(api.items.snooze, {
				itemId: eventItemId,
				preset: "tomorrow",
			}),
		).rejects.toThrow("Events can't be snoozed");
		await expect(
			identity.mutation(api.items.snooze, {
				itemId: doneItemId,
				preset: "tomorrow",
			}),
		).rejects.toThrow("Only open items can be snoozed");
		await expect(
			identity.mutation(api.items.snooze, { itemId: openItemId }),
		).rejects.toThrow("Provide either a preset or a due date");
		await expect(
			identity.mutation(api.items.snooze, {
				itemId: openItemId,
				preset: "tomorrow",
				dueAt: now,
			}),
		).rejects.toThrow("Provide either a preset or a due date");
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

	test("setStatus returns reopened overdue items to the overdue inbox section", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_500_000_000;
		const dueAt = now - 86_400_000;
		const { userId, householdId } = await seedHousehold(t, now);

		const itemId = await t.run(async (ctx) => {
			await ctx.db.insert("items", {
				householdId,
				status: "done",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Older done task",
				dueAt: now - 3 * 86_400_000,
				primaryDateAt: now - 3 * 86_400_000,
				visiblePrimaryDateAt: now - 3 * 86_400_000,
				completedAt: now - 3 * 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("items", {
				householdId,
				status: "done",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Another older done task",
				dueAt: now - 2 * 86_400_000,
				primaryDateAt: now - 2 * 86_400_000,
				visiblePrimaryDateAt: now - 2 * 86_400_000,
				completedAt: now - 2 * 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			return await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Overdue task",
				dueAt,
				primaryDateAt: dueAt,
				visiblePrimaryDateAt: dueAt,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.setStatus, {
			itemId,
			status: "done",
		});
		await t.withIdentity(asUserIdentity(userId)).mutation(api.items.setStatus, {
			itemId,
			status: "active",
		});

		const items = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.items.listByHousehold, {
				householdId,
				limit: 2,
				includeOpenItems: true,
			});
		const reopenedItem = items.find((item) => item._id === itemId);

		expect(reopenedItem).toMatchObject({
			status: "active",
			actionability: "action",
			dueAt,
			visiblePrimaryDateAt: dueAt,
		});
		expect(reopenedItem?.completedAt).toBeUndefined();
		expect(reopenedItem?.dueAt).toBeLessThan(now);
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
