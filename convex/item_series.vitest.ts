import { localDateTimeToEpoch } from "@solenne/recurrence";
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

// Bind the tester type to this schema so ctx.db keeps table/index typing
// inside t.run (Tester erases the schema generic).
const createTester = () => convexTest(schema, modules);
type Tester = ReturnType<typeof createTester>;

const TZ = "Asia/Singapore";

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

const seedHousehold = async (t: Tester, now: number) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Planner",
			tokenIdentifier: `test|series-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Home",
			timezone: TZ,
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

const baseFields = {
	actionability: "action" as const,
	type: "event" as const,
	title: "Soccer practice",
	summary: null,
	location: null,
	ownerUserId: null,
	allDay: null,
	dueAt: null,
	endAt: null,
};

const listSeriesItems = (t: Tester, seriesId: Id<"itemSeries">) =>
	t.run(async (ctx) =>
		ctx.db
			.query("items")
			.withIndex("by_seriesId_and_occurrenceDate", (q) =>
				q.eq("seriesId", seriesId),
			)
			.collect(),
	);

// Anchor: Tue 2026-07-07 16:00 Singapore time.
const ANCHOR_START = localDateTimeToEpoch("2026-07-07", 16 * 60, TZ);

const createWeeklySeries = async (
	t: Tester,
	userId: Id<"users">,
	householdId: Id<"households">,
	overrides?: {
		recurrence?: Partial<{
			frequency: "daily" | "weekly" | "monthly" | "yearly";
			interval: number;
			byWeekdays: number[];
			untilDate: string;
			count: number;
		}>;
	},
) =>
	(await t.withIdentity(asUserIdentity(userId)).mutation(api.items.create, {
		householdId,
		...baseFields,
		startAt: ANCHOR_START,
		recurrence: {
			frequency: "weekly",
			interval: 1,
			...overrides?.recurrence,
		},
	})) as { itemId: Id<"items">; seriesId: Id<"itemSeries"> };

describe("recurring series creation", () => {
	test("create without recurrence keeps the single-item shape untouched", async () => {
		const t = createTester();
		const now = Date.now();
		const { userId, householdId } = await seedHousehold(t, now);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.items.create, {
				householdId,
				...baseFields,
				startAt: ANCHOR_START,
			});

		expect("seriesId" in result).toBe(false);
		const item = await t.run(async (ctx) => ctx.db.get(result.itemId));
		expect(item?.seriesId).toBeUndefined();
		expect(item?.occurrenceDate).toBeUndefined();
		expect(item?.startAt).toBe(ANCHOR_START);
		expect(item?.status).toBe("new");
	});

	test("create with recurrence materializes the horizon", async () => {
		const t = createTester();
		vi.useFakeTimers();
		vi.setSystemTime(localDateTimeToEpoch("2026-07-06", 12 * 60, TZ));
		try {
			const now = Date.now();
			const { userId, householdId } = await seedHousehold(t, now);

			const result = await createWeeklySeries(t, userId, householdId);
			expect(result.seriesId).toBeDefined();

			// First occurrence exists synchronously.
			const first = await t.run(async (ctx) => ctx.db.get(result.itemId));
			expect(first?.seriesId).toBe(result.seriesId);
			expect(first?.occurrenceDate).toBe("2026-07-07");
			expect(first?.startAt).toBe(ANCHOR_START);

			await t.finishAllScheduledFunctions(vi.runAllTimers);

			const occurrences = await listSeriesItems(
				t,
				result.seriesId as Id<"itemSeries">,
			);
			// 90-day horizon from 2026-07-06 → weekly Tuesdays through 2026-10-04.
			expect(occurrences).toHaveLength(13);
			expect(occurrences.map((o) => o.occurrenceDate).slice(0, 3)).toEqual([
				"2026-07-07",
				"2026-07-14",
				"2026-07-21",
			]);
			// Every occurrence carries the template and correct local time.
			for (const occurrence of occurrences) {
				expect(occurrence.title).toBe("Soccer practice");
				expect(occurrence.status).toBe("new");
				expect(occurrence.startAt).toBe(
					localDateTimeToEpoch(occurrence.occurrenceDate as string, 960, TZ),
				);
			}
		} finally {
			vi.useRealTimers();
		}
	});

	test("weekly rule excluding the anchor weekday starts on the first selected day", async () => {
		const t = createTester();
		vi.useFakeTimers();
		vi.setSystemTime(localDateTimeToEpoch("2026-07-06", 12 * 60, TZ));
		try {
			const now = Date.now();
			const { userId, householdId } = await seedHousehold(t, now);

			// Tuesday-dated item repeating on Thursdays only.
			const result = await createWeeklySeries(t, userId, householdId, {
				recurrence: { byWeekdays: [4] },
			});

			const first = await t.run(async (ctx) => ctx.db.get(result.itemId));
			expect(first?.occurrenceDate).toBe("2026-07-09");
			expect(first?.startAt).toBe(localDateTimeToEpoch("2026-07-09", 960, TZ));

			const series = await t.run(async (ctx) =>
				ctx.db.get(result.seriesId as Id<"itemSeries">),
			);
			expect(series?.anchorDate).toBe("2026-07-09");

			await t.finishAllScheduledFunctions(vi.runAllTimers);
			const occurrences = await listSeriesItems(
				t,
				result.seriesId as Id<"itemSeries">,
			);
			expect(occurrences.map((o) => o.occurrenceDate).slice(0, 3)).toEqual([
				"2026-07-09",
				"2026-07-16",
				"2026-07-23",
			]);
		} finally {
			vi.useRealTimers();
		}
	});

	test("first selected weekday can fall a full interval later", async () => {
		const t = createTester();
		vi.useFakeTimers();
		vi.setSystemTime(localDateTimeToEpoch("2026-07-06", 12 * 60, TZ));
		try {
			const now = Date.now();
			const { userId, householdId } = await seedHousehold(t, now);

			// Tuesday anchor, every 2 weeks on Mondays: this week's Monday is
			// already past, so the series starts Monday of week 2.
			const result = await createWeeklySeries(t, userId, householdId, {
				recurrence: { interval: 2, byWeekdays: [1] },
			});

			const first = await t.run(async (ctx) => ctx.db.get(result.itemId));
			expect(first?.occurrenceDate).toBe("2026-07-20");
		} finally {
			vi.useRealTimers();
		}
	});

	test("weekday rule whose end date precedes any occurrence is rejected", async () => {
		const t = createTester();
		const now = Date.now();
		const { userId, householdId } = await seedHousehold(t, now);

		await expect(
			createWeeklySeries(t, userId, householdId, {
				recurrence: { byWeekdays: [4], untilDate: "2026-07-08" },
			}),
		).rejects.toThrow(/no occurrences/i);
	});

	test("recurrence on an undated item is rejected", async () => {
		const t = createTester();
		const now = Date.now();
		const { userId, householdId } = await seedHousehold(t, now);

		await expect(
			t.withIdentity(asUserIdentity(userId)).mutation(api.items.create, {
				householdId,
				...baseFields,
				startAt: null,
				recurrence: { frequency: "daily", interval: 1 },
			}),
		).rejects.toThrow(/start or due date/i);
	});

	test("invalid recurrence rules are rejected", async () => {
		const t = createTester();
		const now = Date.now();
		const { userId, householdId } = await seedHousehold(t, now);

		await expect(
			createWeeklySeries(t, userId, householdId, {
				recurrence: { interval: 0 },
			}),
		).rejects.toThrow(/interval/i);
	});

	test("count end condition stops the series", async () => {
		const t = createTester();
		vi.useFakeTimers();
		vi.setSystemTime(localDateTimeToEpoch("2026-07-06", 12 * 60, TZ));
		try {
			const now = Date.now();
			const { userId, householdId } = await seedHousehold(t, now);
			const result = await createWeeklySeries(t, userId, householdId, {
				recurrence: { count: 3 },
			});
			await t.finishAllScheduledFunctions(vi.runAllTimers);

			const occurrences = await listSeriesItems(
				t,
				result.seriesId as Id<"itemSeries">,
			);
			expect(occurrences.map((o) => o.occurrenceDate)).toEqual([
				"2026-07-07",
				"2026-07-14",
				"2026-07-21",
			]);
			const series = await t.run(async (ctx) =>
				ctx.db.get(result.seriesId as Id<"itemSeries">),
			);
			expect(series?.status).toBe("ended");
			expect(series?.generatedCount).toBe(3);
		} finally {
			vi.useRealTimers();
		}
	});
});

describe("materialization idempotency", () => {
	const setup = async () => {
		const t = createTester();
		vi.setSystemTime(localDateTimeToEpoch("2026-07-06", 12 * 60, TZ));
		const now = Date.now();
		const { userId, householdId } = await seedHousehold(t, now);
		const result = await createWeeklySeries(t, userId, householdId);
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		return {
			t,
			userId,
			householdId,
			seriesId: result.seriesId as Id<"itemSeries">,
			itemId: result.itemId,
		};
	};

	test("rerunning materializeSeries and topUpAllSeries adds no duplicates", async () => {
		vi.useFakeTimers();
		try {
			const { t, seriesId } = await setup();
			const before = await listSeriesItems(t, seriesId);

			await t.mutation(internal.item_series.materializeSeries, { seriesId });
			await t.mutation(internal.item_series.topUpAllSeries, {});
			await t.finishAllScheduledFunctions(vi.runAllTimers);

			const after = await listSeriesItems(t, seriesId);
			expect(after).toHaveLength(before.length);
		} finally {
			vi.useRealTimers();
		}
	});

	test("dismissed and completed occurrences keep their slots", async () => {
		vi.useFakeTimers();
		try {
			const { t, userId, seriesId } = await setup();
			const occurrences = await listSeriesItems(t, seriesId);
			const [first, second] = occurrences;

			await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.items.setStatus, {
					itemId: first._id,
					status: "done",
				});
			await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.items.dismiss, { itemId: second._id });

			await t.mutation(internal.item_series.materializeSeries, { seriesId });
			await t.finishAllScheduledFunctions(vi.runAllTimers);

			const after = await listSeriesItems(t, seriesId);
			expect(after).toHaveLength(occurrences.length);
			const firstAfter = after.find((o) => o._id === first._id);
			const secondAfter = after.find((o) => o._id === second._id);
			expect(firstAfter?.status).toBe("done");
			expect(secondAfter?.status).toBe("dismissed");
		} finally {
			vi.useRealTimers();
		}
	});

	test("advancing time tops the horizon up", async () => {
		vi.useFakeTimers();
		try {
			const { t, seriesId } = await setup();
			const before = await listSeriesItems(t, seriesId);

			vi.setSystemTime(localDateTimeToEpoch("2026-08-03", 12 * 60, TZ));
			await t.mutation(internal.item_series.topUpAllSeries, {});
			await t.finishAllScheduledFunctions(vi.runAllTimers);

			const after = await listSeriesItems(t, seriesId);
			expect(after.length).toBeGreaterThan(before.length);
		} finally {
			vi.useRealTimers();
		}
	});
});

describe("this-and-future edits", () => {
	const setup = async () => {
		const t = createTester();
		vi.setSystemTime(localDateTimeToEpoch("2026-07-06", 12 * 60, TZ));
		const now = Date.now();
		const { userId, householdId } = await seedHousehold(t, now);
		const result = await createWeeklySeries(t, userId, householdId);
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		const occurrences = await listSeriesItems(
			t,
			result.seriesId as Id<"itemSeries">,
		);
		return {
			t,
			userId,
			householdId,
			seriesId: result.seriesId as Id<"itemSeries">,
			occurrences,
		};
	};

	const editArgs = (item: Doc<"items">) => ({
		itemId: item._id,
		...baseFields,
		title: "Swim practice",
		startAt: item.startAt as number,
	});

	test("split ends the old series and regenerates under the new rule", async () => {
		vi.useFakeTimers();
		try {
			const { t, userId, seriesId, occurrences } = await setup();
			const doneTarget = occurrences[1];
			const splitTarget = occurrences[3];
			const futureBefore = occurrences.filter(
				(o) =>
					(o.occurrenceDate as string) >=
					(splitTarget.occurrenceDate as string),
			);
			expect(futureBefore.length).toBeGreaterThan(2);

			// A completed occurrence after the split point must survive.
			await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.items.setStatus, {
					itemId: occurrences[5]._id,
					status: "done",
				});
			await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.items.setStatus, {
					itemId: doneTarget._id,
					status: "done",
				});

			const result = await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.item_series.updateThisAndFuture, {
					...editArgs(splitTarget),
					recurrence: { frequency: "weekly", interval: 2 },
				});
			await t.finishAllScheduledFunctions(vi.runAllTimers);

			// Old series is ended and truncated to just before the split.
			const oldSeries = await t.run(async (ctx) => ctx.db.get(seriesId));
			expect(oldSeries?.status).toBe("ended");
			expect(oldSeries?.untilDate).toBe("2026-07-27");

			// Untouched future occurrences of the old series are gone; the
			// completed one after the split survives as history.
			const oldRemaining = await listSeriesItems(t, seriesId);
			const oldDates = oldRemaining.map((o) => o.occurrenceDate);
			expect(oldDates).toContain(occurrences[5].occurrenceDate);
			expect(
				oldRemaining.filter(
					(o) =>
						(o.occurrenceDate as string) >=
							(splitTarget.occurrenceDate as string) && o.status === "new",
				),
			).toHaveLength(0);

			// The edited occurrence now heads the new series with edited fields.
			const newSeriesId = result.seriesId as Id<"itemSeries">;
			expect(newSeriesId).not.toBe(seriesId);
			const edited = await t.run(async (ctx) => ctx.db.get(splitTarget._id));
			expect(edited?.seriesId).toBe(newSeriesId);
			expect(edited?.title).toBe("Swim practice");

			// New series regenerated on the every-2-weeks cadence.
			const newOccurrences = await listSeriesItems(t, newSeriesId);
			expect(newOccurrences.map((o) => o.occurrenceDate).slice(0, 3)).toEqual([
				"2026-07-28",
				"2026-08-11",
				"2026-08-25",
			]);
			for (const occurrence of newOccurrences) {
				expect(occurrence.title).toBe("Swim practice");
			}
		} finally {
			vi.useRealTimers();
		}
	});

	test("stop repeating detaches the occurrence and deletes the future", async () => {
		vi.useFakeTimers();
		try {
			const { t, userId, seriesId, occurrences } = await setup();
			const target = occurrences[2];

			const result = await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.item_series.updateThisAndFuture, {
					...editArgs(target),
					recurrence: null,
				});
			await t.finishAllScheduledFunctions(vi.runAllTimers);

			expect(result.seriesId).toBeNull();
			const detached = await t.run(async (ctx) => ctx.db.get(target._id));
			expect(detached?.seriesId).toBeUndefined();
			expect(detached?.occurrenceDate).toBeUndefined();
			expect(detached?.title).toBe("Swim practice");

			const remaining = await listSeriesItems(t, seriesId);
			expect(remaining.map((o) => o.occurrenceDate)).toEqual([
				"2026-07-07",
				"2026-07-14",
			]);
		} finally {
			vi.useRealTimers();
		}
	});

	test("splitting at the first occurrence deletes the old series", async () => {
		vi.useFakeTimers();
		try {
			const { t, userId, seriesId, occurrences } = await setup();
			const target = occurrences[0];

			await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.item_series.updateThisAndFuture, {
					...editArgs(target),
					recurrence: { frequency: "weekly", interval: 1 },
				});
			await t.finishAllScheduledFunctions(vi.runAllTimers);

			const oldSeries = await t.run(async (ctx) => ctx.db.get(seriesId));
			expect(oldSeries?.status).toBe("deleted");
			expect(await listSeriesItems(t, seriesId)).toHaveLength(0);
		} finally {
			vi.useRealTimers();
		}
	});

	test("deleteThisAndFuture dismisses the target and prunes the future", async () => {
		vi.useFakeTimers();
		try {
			const { t, userId, seriesId, occurrences } = await setup();
			const target = occurrences[2];

			await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.item_series.deleteThisAndFuture, {
					itemId: target._id,
				});
			await t.finishAllScheduledFunctions(vi.runAllTimers);

			const remaining = await listSeriesItems(t, seriesId);
			expect(remaining.map((o) => o.occurrenceDate)).toEqual([
				"2026-07-07",
				"2026-07-14",
				"2026-07-21",
			]);
			const dismissed = await t.run(async (ctx) => ctx.db.get(target._id));
			expect(dismissed?.status).toBe("dismissed");

			const series = await t.run(async (ctx) => ctx.db.get(seriesId));
			expect(series?.status).toBe("ended");
			expect(series?.untilDate).toBe("2026-07-20");

			// A later top-up never resurrects the deleted occurrences.
			await t.mutation(internal.item_series.topUpAllSeries, {});
			await t.finishAllScheduledFunctions(vi.runAllTimers);
			expect(await listSeriesItems(t, seriesId)).toHaveLength(3);
		} finally {
			vi.useRealTimers();
		}
	});

	test("non-series items are rejected", async () => {
		const t = createTester();
		const now = Date.now();
		const { userId, householdId } = await seedHousehold(t, now);
		const single = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.items.create, {
				householdId,
				...baseFields,
				startAt: ANCHOR_START,
			});

		await expect(
			t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.item_series.deleteThisAndFuture, {
					itemId: single.itemId,
				}),
		).rejects.toThrow(/not part of a repeating series/i);
	});

	test("non-members cannot touch a series", async () => {
		vi.useFakeTimers();
		try {
			const { t, occurrences } = await setup();
			const outsiderId = await t.run(async (ctx) =>
				ctx.db.insert("users", {
					name: "Outsider",
					tokenIdentifier: "test|outsider",
					createdAt: Date.now(),
					updatedAt: Date.now(),
				}),
			);
			await expect(
				t
					.withIdentity(asUserIdentity(outsiderId))
					.mutation(api.item_series.deleteThisAndFuture, {
						itemId: occurrences[0]._id,
					}),
			).rejects.toThrow();
		} finally {
			vi.useRealTimers();
		}
	});
});

describe("getForItem", () => {
	test("returns rule details for occurrences and null otherwise", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(localDateTimeToEpoch("2026-07-06", 12 * 60, TZ));
		try {
			const t = createTester();
			const now = Date.now();
			const { userId, householdId } = await seedHousehold(t, now);
			const result = await createWeeklySeries(t, userId, householdId, {
				recurrence: { byWeekdays: [2, 4] },
			});

			const info = await t
				.withIdentity(asUserIdentity(userId))
				.query(api.item_series.getForItem, { itemId: result.itemId });
			expect(info?.seriesId).toBe(result.seriesId);
			expect(info?.frequency).toBe("weekly");
			expect(info?.byWeekdays).toEqual([2, 4]);
			expect(info?.label).toBe("Weekly on Tue, Thu");

			const single = await t
				.withIdentity(asUserIdentity(userId))
				.mutation(api.items.create, {
					householdId,
					...baseFields,
					startAt: ANCHOR_START,
				});
			expect(
				await t
					.withIdentity(asUserIdentity(userId))
					.query(api.item_series.getForItem, { itemId: single.itemId }),
			).toBeNull();
		} finally {
			vi.useRealTimers();
		}
	});
});
