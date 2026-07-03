import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const DAY_MS = 86_400_000;

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

const seedHousehold = async (
	t: ReturnType<typeof convexTest>,
	now: number,
	timezone = "America/New_York",
) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Widget Owner",
			tokenIdentifier: `test|widget-owner-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Home",
			timezone,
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

const seedItem = async (
	t: ReturnType<typeof convexTest>,
	householdId: Id<"households">,
	now: number,
	patch: Partial<{
		status: "new" | "active" | "done" | "dismissed";
		actionability: "action" | "fyi";
		ownerUserId: Id<"users">;
		dueAt: number;
		startAt: number;
		endAt: number;
		allDay: boolean;
		title: string;
	}>,
) =>
	t.run(async (ctx) => {
		await ctx.db.insert("items", {
			householdId,
			status: patch.status ?? "new",
			actionability: patch.actionability,
			ownerUserId: patch.ownerUserId,
			type: "task",
			origin: "ai",
			changeState: "none",
			needsReview: false,
			title: patch.title ?? "Widget item",
			dueAt: patch.dueAt,
			startAt: patch.startAt,
			endAt: patch.endAt,
			allDay: patch.allDay,
			createdAt: now,
			updatedAt: now,
		});
	});

describe("widget today snapshot", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	// Noon EDT on Friday 2026-07-03.
	const NOON_EDT = Date.UTC(2026, 6, 3, 16);
	// Local-day bounds in America/New_York (UTC-4 in July).
	const TODAY_START = Date.UTC(2026, 6, 3, 4);

	test("buckets events and due items into local today/tomorrow", async () => {
		const t = convexTest(schema, modules);
		vi.setSystemTime(NOON_EDT);
		const { userId, householdId } = await seedHousehold(t, NOON_EDT);

		await seedItem(t, householdId, NOON_EDT, {
			title: "Afternoon pickup",
			startAt: Date.UTC(2026, 6, 3, 20),
			ownerUserId: userId,
		});
		// 21:00 local on July 3 — crosses the UTC date line but is still today.
		await seedItem(t, householdId, NOON_EDT, {
			title: "Late recital",
			startAt: Date.UTC(2026, 6, 4, 1),
		});
		await seedItem(t, householdId, NOON_EDT, {
			title: "Tomorrow swim",
			startAt: Date.UTC(2026, 6, 4, 16),
		});
		await seedItem(t, householdId, NOON_EDT, {
			title: "Overdue payment",
			dueAt: NOON_EDT - 2 * DAY_MS,
		});
		// All-day due today: boundary is local end of day, so not overdue at noon.
		await seedItem(t, householdId, NOON_EDT, {
			title: "Return form",
			dueAt: TODAY_START,
			allDay: true,
		});
		await seedItem(t, householdId, NOON_EDT, {
			title: "Due tomorrow",
			dueAt: NOON_EDT + DAY_MS,
		});
		await seedItem(t, householdId, NOON_EDT, {
			title: "FYI due",
			actionability: "fyi",
			dueAt: NOON_EDT + 2 * 60 * 60 * 1000,
		});
		await seedItem(t, householdId, NOON_EDT, {
			title: "Done",
			status: "done",
			dueAt: NOON_EDT + 60 * 60 * 1000,
		});

		const snapshot = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.widget.getTodaySnapshot, { householdId });

		expect(snapshot).not.toBeNull();
		expect(snapshot?.schemaVersion).toBe(1);
		expect(snapshot?.timezone).toBe("America/New_York");
		expect(snapshot?.householdName).toBe("Home");
		expect(snapshot?.days).toHaveLength(2);
		expect(snapshot?.days[0]?.dateKey).toBe("2026-07-03");
		expect(snapshot?.days[1]?.dateKey).toBe("2026-07-04");

		expect(snapshot?.days[0]?.events.map((event) => event.title)).toEqual([
			"Afternoon pickup",
			"Late recital",
		]);
		expect(snapshot?.days[0]?.events[0]?.mine).toBe(true);
		expect(snapshot?.days[0]?.events[1]?.mine).toBe(false);
		expect(snapshot?.days[1]?.events.map((event) => event.title)).toEqual([
			"Tomorrow swim",
		]);

		expect(snapshot?.days[0]?.due.map((due) => due.title)).toEqual([
			"Overdue payment",
			"Return form",
		]);
		expect(snapshot?.days[0]?.due[0]?.overdue).toBe(true);
		expect(snapshot?.days[0]?.due[1]?.overdue).toBe(false);
		expect(snapshot?.days[1]?.due.map((due) => due.title)).toEqual([
			"Due tomorrow",
		]);
	});

	test("does not repeat event items as due rows", async () => {
		const t = convexTest(schema, modules);
		vi.setSystemTime(NOON_EDT);
		const { userId, householdId } = await seedHousehold(t, NOON_EDT);

		await seedItem(t, householdId, NOON_EDT, {
			title: "Recital with RSVP due",
			startAt: Date.UTC(2026, 6, 3, 22),
			dueAt: Date.UTC(2026, 6, 3, 22),
		});

		const snapshot = await t
			.withIdentity(asUserIdentity(userId))
			.query(api.widget.getTodaySnapshot, { householdId });

		expect(snapshot?.days[0]?.events).toHaveLength(1);
		expect(snapshot?.days[0]?.due).toHaveLength(0);
	});

	test("inbox counts match getActionableBadgeCount", async () => {
		const t = convexTest(schema, modules);
		vi.setSystemTime(NOON_EDT);
		const { userId, householdId } = await seedHousehold(t, NOON_EDT);

		await seedItem(t, householdId, NOON_EDT, {
			title: "Overdue",
			dueAt: NOON_EDT - DAY_MS,
		});
		await seedItem(t, householdId, NOON_EDT, {
			title: "Due soon",
			status: "active",
			dueAt: NOON_EDT + DAY_MS,
		});
		await seedItem(t, householdId, NOON_EDT, {
			title: "Undated action",
		});
		await seedItem(t, householdId, NOON_EDT, {
			title: "FYI",
			actionability: "fyi",
			dueAt: NOON_EDT - DAY_MS,
		});

		const identity = t.withIdentity(asUserIdentity(userId));
		const snapshot = await identity.query(api.widget.getTodaySnapshot, {
			householdId,
		});
		const badge = await identity.query(api.inbox.getActionableBadgeCount, {
			householdId,
		});

		expect(badge.count).toBeGreaterThan(0);
		expect(snapshot?.inbox).toEqual(badge);
	});

	test("returns null when unauthenticated and rejects outsiders", async () => {
		const t = convexTest(schema, modules);
		vi.setSystemTime(NOON_EDT);
		const { householdId } = await seedHousehold(t, NOON_EDT);

		const anonymous = await t.query(api.widget.getTodaySnapshot, {
			householdId,
		});
		expect(anonymous).toBeNull();

		const outsiderId = await t.run(async (ctx) =>
			ctx.db.insert("users", {
				name: "Outsider",
				tokenIdentifier: `test|outsider-${NOON_EDT}`,
				createdAt: NOON_EDT,
				updatedAt: NOON_EDT,
			}),
		);
		await expect(
			t
				.withIdentity(asUserIdentity(outsiderId))
				.query(api.widget.getTodaySnapshot, { householdId }),
		).rejects.toThrow("Not a member of this household");
	});
});
