import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const DAY_MS = 24 * 60 * 60 * 1000;
const DEMO_EMAIL = "demo@example.com";

function asUserIdentity(userId: Id<"users">) {
	return {
		subject: `${userId}|test-session`,
		tokenIdentifier: `test|${userId}`,
	};
}

async function seedDemo() {
	const t = convexTest(schema, modules);
	const now = Date.now();
	const demoUserId = await t.run(async (ctx) =>
		ctx.db.insert("users", {
			name: "Maya Tan",
			email: DEMO_EMAIL,
			tokenIdentifier: "test|demo",
			createdAt: now,
			updatedAt: now,
		}),
	);
	const result = await t.mutation(internal.seed.seedScreenshotDemo, {
		email: DEMO_EMAIL,
	});
	return { t, demoUserId, result };
}

describe("seedScreenshotDemo", () => {
	test("requires an existing user for the email", async () => {
		const t = convexTest(schema, modules);
		await expect(
			t.mutation(internal.seed.seedScreenshotDemo, {
				email: "missing@example.com",
			}),
		).rejects.toThrow(/No user with email/);
	});

	test("completes onboarding so the app routes to the inbox", async () => {
		const { t, demoUserId } = await seedDemo();
		const onboarding = await t
			.withIdentity(asUserIdentity(demoUserId))
			.query(api.onboarding.getMobileOnboardingState, {});
		expect(onboarding.step).toBe("complete");
	});

	test("populates every inbox section, the review queue, and emails", async () => {
		const { t, result } = await seedDemo();
		const now = Date.now();

		const items = await t.run(async (ctx) =>
			ctx.db
				.query("items")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", result.householdId),
				)
				.collect(),
		);
		expect(items).toHaveLength(result.itemCount);

		const isOpenAction = (i: Doc<"items">) =>
			i.actionability === "action" &&
			(i.status === "new" || i.status === "active");
		const isOpenEvent = (i: Doc<"items">) =>
			i.actionability === "fyi" &&
			(i.status === "new" || i.status === "active");

		// Mirrors packages/items groupItemsIntoInboxSections (the source of truth,
		// unit-tested there); we only assert each bucket is non-empty here.
		const overdue = items.filter(
			(i) => isOpenAction(i) && i.dueAt !== undefined && i.dueAt < now,
		);
		const needsActionDated = items.filter(
			(i) =>
				isOpenAction(i) &&
				i.dueAt !== undefined &&
				i.dueAt >= now &&
				i.dueAt <= now + 7 * DAY_MS,
		);
		const needsActionUndated = items.filter(
			(i) =>
				isOpenAction(i) && i.dueAt === undefined && i.startAt === undefined,
		);
		const upcomingEvents = items.filter(
			(i) =>
				isOpenEvent(i) &&
				i.startAt !== undefined &&
				i.startAt >= now &&
				i.startAt <= now + 7 * DAY_MS,
		);
		const laterEvents = items.filter(
			(i) =>
				isOpenEvent(i) &&
				i.startAt !== undefined &&
				i.startAt > now + 7 * DAY_MS,
		);
		const done = items.filter(
			(i) =>
				i.status === "done" &&
				i.completedAt !== undefined &&
				i.completedAt >= now - 14 * DAY_MS,
		);

		expect(overdue.length).toBeGreaterThan(0);
		expect(needsActionDated.length).toBeGreaterThan(0);
		expect(needsActionUndated.length).toBeGreaterThan(0);
		expect(upcomingEvents.length).toBeGreaterThan(0);
		// "Later" must span at least two months for the month-grouped UI to shine.
		expect(laterEvents.length).toBeGreaterThan(0);
		const laterMonths = new Set(
			laterEvents.map((i) => new Date(i.startAt as number).getMonth()),
		);
		expect(laterMonths.size).toBeGreaterThanOrEqual(2);
		expect(done.length).toBeGreaterThan(0);

		const candidates = await t.run(async (ctx) =>
			ctx.db
				.query("extractionCandidates")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", result.householdId).eq("status", "pendingReview"),
				)
				.collect(),
		);
		expect(candidates).toHaveLength(result.candidateCount);
		expect(candidates.length).toBe(6);
		// One candidate carries an attachment so the paperclip affordance shows.
		expect(candidates.some((c) => c.evidenceSource === "attachment")).toBe(
			true,
		);
		// The fall newsletter is extracted into several candidates from one message,
		// showcasing multi-item extraction in the review queue.
		const candidatesPerMessage = new Map<string, number>();
		for (const c of candidates) {
			const key = c.messageId as string;
			candidatesPerMessage.set(key, (candidatesPerMessage.get(key) ?? 0) + 1);
		}
		expect(Math.max(...candidatesPerMessage.values())).toBeGreaterThanOrEqual(
			3,
		);

		const messages = await t.run(async (ctx) =>
			ctx.db
				.query("messages")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", result.householdId),
				)
				.collect(),
		);
		expect(messages).toHaveLength(result.messageCount);

		// A clean, stable forwarding address on the main domain (no random suffix).
		expect(result.forwardingAddress).toBe("bennett-family@solenne.life");
		const forwardingSource = await t.run(async (ctx) =>
			ctx.db
				.query("sources")
				.withIndex("by_householdId_and_kind", (q) =>
					q.eq("householdId", result.householdId).eq("kind", "forwardingEmail"),
				)
				.unique(),
		);
		expect(forwardingSource?.forwardingAddress).toBe(
			"bennett-family@solenne.life",
		);

		// Two household members so assignee badges ("You" / "Jordan") render.
		const members = await t.run(async (ctx) =>
			ctx.db
				.query("householdMembers")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", result.householdId),
				)
				.collect(),
		);
		expect(members).toHaveLength(2);
	});

	test("reset makes re-runs idempotent", async () => {
		const { t } = await seedDemo();
		const second = await t.mutation(internal.seed.seedScreenshotDemo, {
			email: DEMO_EMAIL,
		});

		const households = await t.run(async (ctx) =>
			ctx.db.query("households").collect(),
		);
		expect(households).toHaveLength(1);

		const items = await t.run(async (ctx) =>
			ctx.db
				.query("items")
				.withIndex("by_householdId", (q) =>
					q.eq("householdId", second.householdId),
				)
				.collect(),
		);
		expect(items).toHaveLength(second.itemCount);

		// The seeded partner user is not duplicated across runs.
		const partners = await t.run(async (ctx) =>
			ctx.db
				.query("users")
				.withIndex("email", (q) => q.eq("email", "jordan@solenne.seed"))
				.collect(),
		);
		expect(partners).toHaveLength(1);
	});
});
