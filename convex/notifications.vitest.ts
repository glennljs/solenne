import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { renderNotificationEmail } from "./lib/notification_email_templates";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const seedHousehold = async (t: ReturnType<typeof convexTest>, now: number) =>
	t.run(async (ctx) => {
		const ownerId = await ctx.db.insert("users", {
			name: "Owner",
			email: "owner@example.com",
			tokenIdentifier: `test|owner-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const memberId = await ctx.db.insert("users", {
			name: "Member",
			email: "member@example.com",
			tokenIdentifier: `test|member-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Home",
			timezone: "UTC",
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
		await ctx.db.insert("householdMembers", {
			householdId,
			userId: memberId,
			role: "member",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});
		return { ownerId, memberId, householdId };
	});

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("notifications", () => {
	test("requires idempotency and deduplicates events", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_000_000_000;
		const { householdId } = await seedHousehold(t, now);

		await expect(
			t.mutation(internal.notifications.enqueue, {
				type: "ingestionReceipt",
				idempotencyKey: "",
				householdId,
				metadata: {},
			}),
		).rejects.toThrow("Notification idempotencyKey is required");

		const firstId = await t.mutation(internal.notifications.enqueue, {
			type: "ingestionReceipt",
			idempotencyKey: `ingestionReceipt:${householdId}:${now}`,
			householdId,
			metadata: { candidateTitles: ["Permission slip"], reviewCount: 1 },
			coalesceUntil: Date.now() + 600_000,
		});
		const secondId = await t.mutation(internal.notifications.enqueue, {
			type: "ingestionReceipt",
			idempotencyKey: `ingestionReceipt:${householdId}:${now}`,
			householdId,
			metadata: { candidateTitles: ["Lunch form"], reviewCount: 1 },
			coalesceUntil: Date.now() + 600_000,
		});

		expect(secondId).toBe(firstId);
		await t.run(async (ctx) => {
			const events = await ctx.db
				.query("notificationEvents")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(10);
			expect(events).toHaveLength(1);
			expect(events[0].status).toBe("coalescing");
			expect(events[0].metadata.candidateTitles).toEqual([
				"Permission slip",
				"Lunch form",
			]);
			expect(events[0].metadata.reviewCount).toBe(2);
		});
	});

	test("cancels retired review alert events before delivery", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_050_000_000;
		const { householdId } = await seedHousehold(t, now);

		const eventId = await t.run(async (ctx) =>
			ctx.db.insert("notificationEvents", {
				type: "reviewAlert",
				status: "pending",
				idempotencyKey: `reviewAlert:${householdId}:${now}`,
				transactional: false,
				householdId,
				metadata: { candidateTitles: ["Permission slip"], reviewCount: 1 },
				createdAt: now,
				updatedAt: now,
			}),
		);
		await t.mutation(internal.notifications.flushEmailQueue, { limit: 5 });

		await t.run(async (ctx) => {
			const event = await ctx.db.get(eventId);
			expect(event?.status).toBe("canceled");
			expect(event?.canceledReason).toBe("killSwitch");
			const deliveries = await ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", eventId),
				)
				.take(10);
			expect(deliveries).toHaveLength(0);
		});
	});

	test("kill switch cancels non-transactional events before delivery", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_100_000_000;
		const { householdId, ownerId } = await seedHousehold(t, now);
		vi.stubEnv("NON_TRANSACTIONAL_EMAILS_DISABLED", "true");

		const eventId = await t.mutation(internal.notifications.enqueue, {
			type: "weeklyDigest",
			idempotencyKey: `weeklyDigest:${householdId}:${ownerId}:2026-W01`,
			householdId,
			userId: ownerId,
			metadata: { itemTitles: ["Field trip"] },
		});
		await t.mutation(internal.notifications.flushEmailQueue, { limit: 5 });

		await t.run(async (ctx) => {
			const event = await ctx.db.get(eventId);
			expect(event?.status).toBe("canceled");
			expect(event?.canceledReason).toBe("killSwitch");
			const deliveries = await ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", eventId),
				)
				.take(10);
			expect(deliveries).toHaveLength(0);
		});
	});

	test("accepts unsubscribe cancellation reason in stored events", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_125_000_000;
		const { householdId, ownerId } = await seedHousehold(t, now);

		await t.run(async (ctx) => {
			const eventId = await ctx.db.insert("notificationEvents", {
				type: "weeklyDigest",
				status: "canceled",
				idempotencyKey: `weeklyDigest:${householdId}:${ownerId}:unsubscribed`,
				transactional: false,
				householdId,
				userId: ownerId,
				metadata: { itemTitles: ["Field trip"] },
				canceledReason: "recipientUnsubscribed",
				createdAt: now,
				updatedAt: now,
			});

			const event = await ctx.db.get(eventId);
			expect(event?.canceledReason).toBe("recipientUnsubscribed");
		});
	});

	test("respects the ingestion receipt preference", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_150_000_000;
		const { householdId, ownerId } = await seedHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("notificationPrefs", {
				householdId,
				userId: ownerId,
				emailEnabled: true,
				pushEnabled: false,
				digestEnabled: true,
				dueSoonEnabled: true,
				ingestionReceiptEnabled: false,
				changeSummaryEnabled: true,
				createdAt: now,
				updatedAt: now,
			});
		});

		const firstId = await t.mutation(internal.notifications.enqueue, {
			type: "ingestionReceipt",
			idempotencyKey: `ingestionReceipt:${householdId}:${ownerId}:run-1`,
			householdId,
			userId: ownerId,
			metadata: { candidateTitles: ["Pickup child"], totalCount: 1 },
		});
		const secondId = await t.mutation(internal.notifications.enqueue, {
			type: "ingestionReceipt",
			idempotencyKey: `ingestionReceipt:${householdId}:${ownerId}:run-2`,
			householdId,
			userId: ownerId,
			metadata: { candidateTitles: ["Pay invoice"], totalCount: 1 },
		});

		expect(secondId).not.toBe(firstId);
		await t.run(async (ctx) => {
			const event = await ctx.db.get(firstId);
			expect(event?.status).toBe("pending");
			expect(event?.metadata.candidateTitles).toEqual(["Pickup child"]);
			expect(event?.metadata.totalCount).toBe(1);
		});
		await t.mutation(internal.notifications.flushEmailQueue, { limit: 5 });

		await t.run(async (ctx) => {
			const event = await ctx.db.get(firstId);
			expect(event?.status).toBe("canceled");
			expect(event?.canceledReason).toBe("emailDisabled");
			const deliveries = await ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", firstId),
				)
				.take(10);
			expect(deliveries).toMatchObject([
				{
					recipientUserId: ownerId,
					recipientEmail: "owner@example.com",
					status: "skipped",
					error: "emailDisabled",
				},
			]);
		});
	});

	test("suppresses assignment email to the actor", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_200_000_000;
		const { householdId, memberId } = await seedHousehold(t, now);

		const eventId = await t.mutation(internal.notifications.enqueue, {
			type: "assignmentAlert",
			idempotencyKey: `assignment:item:${now}`,
			householdId,
			userId: memberId,
			actorUserId: memberId,
			metadata: { itemTitle: "Bring library book" },
		});
		await t.mutation(internal.notifications.flushEmailQueue, { limit: 5 });

		await t.run(async (ctx) => {
			const event = await ctx.db.get(eventId);
			expect(event?.status).toBe("canceled");
			expect(event?.canceledReason).toBe("actorSuppressed");
			const deliveries = await ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", eventId),
				)
				.take(10);
			expect(deliveries).toMatchObject([
				{
					recipientUserId: memberId,
					recipientEmail: "member@example.com",
					status: "skipped",
					error: "actorSuppressed",
				},
			]);
		});
	});

	test("respects the assignment alert preference", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_225_000_000;
		const { householdId, ownerId, memberId } = await seedHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("notificationPrefs", {
				householdId,
				userId: memberId,
				emailEnabled: true,
				pushEnabled: false,
				digestEnabled: true,
				dueSoonEnabled: true,
				ingestionReceiptEnabled: true,
				assignmentAlertEnabled: false,
				changeSummaryEnabled: true,
				createdAt: now,
				updatedAt: now,
			});
		});

		const eventId = await t.mutation(internal.notifications.enqueue, {
			type: "assignmentAlert",
			idempotencyKey: `assignment:item:${now}`,
			householdId,
			userId: memberId,
			actorUserId: ownerId,
			metadata: { itemTitle: "Bring library book" },
		});
		await t.mutation(internal.notifications.flushEmailQueue, { limit: 5 });

		await t.run(async (ctx) => {
			const event = await ctx.db.get(eventId);
			expect(event?.status).toBe("canceled");
			expect(event?.canceledReason).toBe("emailDisabled");
			const deliveries = await ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", eventId),
				)
				.take(10);
			expect(deliveries).toMatchObject([
				{
					recipientUserId: memberId,
					recipientEmail: "member@example.com",
					status: "skipped",
					error: "emailDisabled",
				},
			]);
		});
	});

	test("defaults assignment alerts off when no preference is saved", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_226_000_000;
		const { householdId, ownerId, memberId } = await seedHousehold(t, now);

		const eventId = await t.mutation(internal.notifications.enqueue, {
			type: "assignmentAlert",
			idempotencyKey: `assignment:item:${now}`,
			householdId,
			userId: memberId,
			actorUserId: ownerId,
			metadata: { itemTitle: "Bring library book" },
		});
		await t.mutation(internal.notifications.flushEmailQueue, { limit: 5 });

		await t.run(async (ctx) => {
			const event = await ctx.db.get(eventId);
			expect(event?.status).toBe("canceled");
			expect(event?.canceledReason).toBe("emailDisabled");
			const deliveries = await ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", eventId),
				)
				.take(10);
			expect(deliveries).toMatchObject([
				{
					recipientUserId: memberId,
					recipientEmail: "member@example.com",
					status: "skipped",
					error: "emailDisabled",
				},
			]);
		});
	});

	test("renders non-transactional email with text and settings footer", () => {
		const event = {
			_id: "event1",
			_creationTime: 1,
			type: "weeklyDigest",
			status: "pending",
			idempotencyKey: "weeklyDigest:home:user:2026-W01",
			transactional: false,
			metadata: {
				householdName: "Home",
				itemTitles: ["Permission slip", "Library books"],
			},
			createdAt: 1,
			updatedAt: 1,
		} as Doc<"notificationEvents">;

		const rendered = renderNotificationEmail({
			event,
			appUrl: "https://app.solenne.life/inbox",
			preferencesUrl: "https://app.solenne.life/settings?tab=notifications",
		});

		expect(rendered.html).not.toContain("{{");
		expect(rendered.text).not.toContain("{{");
		expect(rendered.text).toContain("Manage email settings:");
		expect(rendered.html).toContain("Manage email settings");
		expect(rendered.preheader.length).toBeGreaterThan(0);
	});

	test("renders ingestion receipt without unresolved tokens", () => {
		const event = {
			_id: "event1",
			_creationTime: 1,
			type: "ingestionReceipt",
			status: "pending",
			idempotencyKey: "ingestionReceipt:home:user:window",
			transactional: false,
			metadata: {
				householdName: "Home",
				candidateTitles: ["Pickup child", "Pay field trip invoice"],
				totalCount: 2,
			},
			createdAt: 1,
			updatedAt: 1,
		} as Doc<"notificationEvents">;

		const rendered = renderNotificationEmail({
			event,
			appUrl: "https://app.solenne.life/inbox",
			preferencesUrl: "https://app.solenne.life/settings?tab=notifications",
		});

		expect(rendered.subject).toContain("2 items");
		expect(rendered.html).not.toContain("{{");
		expect(rendered.text).not.toContain("{{");
		expect(rendered.html).toContain("forwarded");
		expect(rendered.text).toContain("Pickup child");
		expect(rendered.text).toContain("Manage email settings:");
	});

	test("renders item rows with meta line in html and text", () => {
		const event = {
			_id: "event1",
			_creationTime: 1,
			type: "dueReminder",
			status: "pending",
			idempotencyKey: "dueReminder:home:user:2026-04-27:summary",
			transactional: false,
			metadata: {
				householdName: "Home",
				dueReminderKind: "summary",
				itemTitles: ["Field trip permission slip"],
			},
			createdAt: 1,
			updatedAt: 1,
		} as Doc<"notificationEvents">;

		const rendered = renderNotificationEmail({
			event,
			appUrl: "https://app.solenne.life/inbox",
			preferencesUrl: "https://app.solenne.life/settings?tab=notifications",
			itemRows: [
				{
					title: "Field trip permission slip",
					meta: "Due Fri, May 8 · Sam",
				},
			],
		});

		expect(rendered.html).toContain("Field trip permission slip");
		expect(rendered.html).toContain("Due Fri, May 8 · Sam");
		expect(rendered.html).toContain(
			'<a href="https://app.solenne.life/inbox">Open Solenne</a>',
		);
		expect(rendered.text).toContain(
			"Open Solenne: https://app.solenne.life/inbox",
		);
		expect(rendered.text).toContain(
			"Field trip permission slip, Due Fri, May 8 · Sam",
		);
	});
});
