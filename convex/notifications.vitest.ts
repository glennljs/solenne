import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { renderNotificationEmail } from "./lib/notification_email_templates";
import { buildPushContent } from "./notifications";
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

const seedPrefs = async (
	t: ReturnType<typeof convexTest>,
	args: {
		householdId: Id<"households">;
		userId: Id<"users">;
		now: number;
		reminderHour?: number;
	},
) =>
	t.run(async (ctx) => {
		await ctx.db.insert("notificationPrefs", {
			householdId: args.householdId,
			userId: args.userId,
			emailEnabled: true,
			pushEnabled: false,
			digestEnabled: true,
			dueSoonEnabled: true,
			ingestionReceiptEnabled: true,
			reminderHour: args.reminderHour,
			createdAt: args.now,
			updatedAt: args.now,
		});
	});

const seedDueItem = async (
	t: ReturnType<typeof convexTest>,
	args: {
		householdId: Id<"households">;
		ownerUserId?: Id<"users">;
		title: string;
		dueAt: number;
		now: number;
	},
) =>
	t.run(async (ctx) => {
		await ctx.db.insert("items", {
			householdId: args.householdId,
			ownerUserId: args.ownerUserId,
			status: "active",
			actionability: "action",
			type: "task",
			origin: "manual",
			changeState: "none",
			needsReview: false,
			title: args.title,
			dueAt: args.dueAt,
			visiblePrimaryDateAt: args.dueAt,
			createdAt: args.now,
			updatedAt: args.now,
		});
	});

afterEach(() => {
	vi.unstubAllEnvs();
	vi.useRealTimers();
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

	test("reads and updates current notification preferences for the signed-in household", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_230_000_000;
		const { ownerId, householdId } = await seedHousehold(t, now);
		const authed = t.withIdentity({
			subject: `${ownerId}|test-session`,
			tokenIdentifier: `test|${ownerId}`,
		});

		await expect(
			authed.query(api.notifications.getCurrentPreferences, {}),
		).resolves.toMatchObject({
			householdId,
			emailEnabled: true,
			digestEnabled: true,
			dueSoonEnabled: true,
			ingestionReceiptEnabled: true,
			assignmentAlertEnabled: false,
			reminderHour: 8,
			pushEnabled: false,
		});

		await authed.mutation(api.notifications.updateCurrentPreferences, {
			emailEnabled: false,
			pushEnabled: true,
			digestEnabled: false,
			assignmentAlertEnabled: true,
		});
		await expect(
			authed.query(api.notifications.getCurrentPreferences, {}),
		).resolves.toMatchObject({
			emailEnabled: false,
			pushEnabled: true,
			digestEnabled: false,
			dueSoonEnabled: true,
			assignmentAlertEnabled: true,
		});

		await authed.mutation(api.notifications.updateCurrentPreferences, {
			dueSoonEnabled: false,
		});
		await expect(
			authed.query(api.notifications.getCurrentPreferences, {}),
		).resolves.toMatchObject({
			emailEnabled: false,
			digestEnabled: false,
			dueSoonEnabled: false,
			assignmentAlertEnabled: true,
		});
	});

	test("registers and disables push devices for the signed-in user", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_230_500_000;
		const { ownerId } = await seedHousehold(t, now);
		const authed = t.withIdentity({
			subject: `${ownerId}|test-session`,
			tokenIdentifier: `test|${ownerId}`,
		});

		await authed.mutation(api.notifications.registerPushDevice, {
			token: "ExponentPushToken[test-token]",
			platform: "ios",
			deviceId: "life.solenne.mobile",
			deviceName: "iPhone",
			appVersion: "0.1.0",
			buildNumber: "1",
			projectId: "project-id",
		});

		await t.run(async (ctx) => {
			const [device] = await ctx.db
				.query("pushDevices")
				.withIndex("by_userId", (q) => q.eq("userId", ownerId))
				.take(10);
			expect(device).toMatchObject({
				userId: ownerId,
				token: "ExponentPushToken[test-token]",
				platform: "ios",
				enabled: true,
				projectId: "project-id",
			});
		});

		await authed.mutation(api.notifications.disablePushDevice, {
			token: "ExponentPushToken[test-token]",
		});

		await t.run(async (ctx) => {
			const [device] = await ctx.db
				.query("pushDevices")
				.withIndex("by_userId", (q) => q.eq("userId", ownerId))
				.take(10);
			expect(device).toMatchObject({
				enabled: false,
				disabledReason: "userDisabled",
			});
		});
	});

	test("hasEnabledPushDevice tracks the user's enabled devices", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_230_600_000;
		const { ownerId } = await seedHousehold(t, now);
		const authed = t.withIdentity({
			subject: `${ownerId}|test-session`,
			tokenIdentifier: `test|${ownerId}`,
		});

		expect(await authed.query(api.notifications.hasEnabledPushDevice, {})).toBe(
			false,
		);

		await authed.mutation(api.notifications.registerPushDevice, {
			token: "ExponentPushToken[test-token]",
			platform: "ios",
		});
		expect(await authed.query(api.notifications.hasEnabledPushDevice, {})).toBe(
			true,
		);

		await authed.mutation(api.notifications.disablePushDevice, {});
		expect(await authed.query(api.notifications.hasEnabledPushDevice, {})).toBe(
			false,
		);
	});

	test("queues push delivery alongside email when push is enabled", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_230_750_000;
		const { householdId, ownerId } = await seedHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("notificationPrefs", {
				householdId,
				userId: ownerId,
				emailEnabled: true,
				pushEnabled: true,
				digestEnabled: true,
				dueSoonEnabled: true,
				ingestionReceiptEnabled: true,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("pushDevices", {
				userId: ownerId,
				token: "ExponentPushToken[test-token]",
				platform: "ios",
				enabled: true,
				lastRegisteredAt: now,
				createdAt: now,
				updatedAt: now,
			});
		});

		const eventId = await t.mutation(internal.notifications.enqueue, {
			type: "dueReminder",
			idempotencyKey: `dueReminder:${householdId}:${ownerId}:summary`,
			householdId,
			userId: ownerId,
			metadata: {
				householdName: "Home",
				itemTitles: ["Bring library book"],
				dueReminderKind: "summary",
			},
		});
		await t.mutation(internal.notifications.flushEmailQueue, { limit: 5 });

		await t.run(async (ctx) => {
			const deliveries = await ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", eventId),
				)
				.collect();
			expect(deliveries.some((delivery) => delivery.channel === "email")).toBe(
				true,
			);
			expect(deliveries).toContainEqual(
				expect.objectContaining({
					channel: "push",
					recipientUserId: ownerId,
					recipientPushToken: "ExponentPushToken[test-token]",
					status: "queued",
				}),
			);
		});
	});

	test("builds targeted push paths for receipts, assignments, and due reminders", () => {
		const baseEvent = {
			_id: "notificationEvents:event",
			_creationTime: 1,
			status: "pending",
			idempotencyKey: "event:key",
			transactional: false,
			metadata: {},
			createdAt: 1,
			updatedAt: 1,
		} as Doc<"notificationEvents">;

		expect(
			buildPushContent({
				...baseEvent,
				type: "ingestionReceipt",
				messageId: "messages:receipt" as Id<"messages">,
			}).path,
		).toBe("/emails/messages%3Areceipt?from=inbox");
		expect(
			buildPushContent({
				...baseEvent,
				type: "ingestionReceipt",
			}).path,
		).toBe("/emails");
		expect(
			buildPushContent({
				...baseEvent,
				type: "assignmentAlert",
				itemId: "items:assigned" as Id<"items">,
			}).path,
		).toBe("/inbox?itemId=items%3Aassigned");
		expect(
			buildPushContent({
				...baseEvent,
				type: "dueReminder",
				metadata: { itemIds: ["items:due" as Id<"items">] },
			}).path,
		).toBe("/inbox?itemId=items%3Adue");
		expect(
			buildPushContent({
				...baseEvent,
				type: "dueReminder",
				metadata: {
					itemIds: [
						"items:first" as Id<"items">,
						"items:second" as Id<"items">,
					],
				},
			}).path,
		).toBe("/inbox");
		expect(
			buildPushContent({
				...baseEvent,
				type: "dueReminder",
			}).path,
		).toBe("/inbox");
	});

	test("keeps weekly digest email eligible but skips push delivery", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_230_800_000;
		const { householdId, ownerId } = await seedHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("notificationPrefs", {
				householdId,
				userId: ownerId,
				emailEnabled: true,
				pushEnabled: true,
				digestEnabled: true,
				dueSoonEnabled: true,
				ingestionReceiptEnabled: true,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("pushDevices", {
				userId: ownerId,
				token: "ExponentPushToken[test-token]",
				platform: "ios",
				enabled: true,
				lastRegisteredAt: now,
				createdAt: now,
				updatedAt: now,
			});
		});

		const eventId = await t.mutation(internal.notifications.enqueue, {
			type: "weeklyDigest",
			idempotencyKey: `weeklyDigest:${householdId}:${ownerId}:2026-W01-push-skip`,
			householdId,
			userId: ownerId,
			metadata: { itemTitles: ["Sports day"] },
		});
		await t.mutation(internal.notifications.flushEmailQueue, { limit: 5 });

		await t.run(async (ctx) => {
			const deliveries = await ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", eventId),
				)
				.collect();
			expect(deliveries.some((delivery) => delivery.channel === "email")).toBe(
				true,
			);
			expect(deliveries.some((delivery) => delivery.channel === "push")).toBe(
				false,
			);
		});
	});

	test("failed push delivery disables invalid devices", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_230_900_000;
		const { householdId, ownerId } = await seedHousehold(t, now);
		const { deliveryId, deviceId } = await t.run(async (ctx) => {
			const pushDeviceId = await ctx.db.insert("pushDevices", {
				userId: ownerId,
				token: "ExponentPushToken[stale-token]",
				platform: "ios",
				enabled: true,
				lastRegisteredAt: now,
				createdAt: now,
				updatedAt: now,
			});
			const eventId = await ctx.db.insert("notificationEvents", {
				type: "dueReminder",
				status: "sent",
				idempotencyKey: `dueReminder:${householdId}:${ownerId}:invalid`,
				transactional: false,
				householdId,
				userId: ownerId,
				metadata: {},
				createdAt: now,
				updatedAt: now,
			});
			const notificationDeliveryId = await ctx.db.insert(
				"notificationDeliveries",
				{
					notificationEventId: eventId,
					recipientUserId: ownerId,
					channel: "push",
					status: "queued",
					pushDeviceId,
					recipientPushToken: "ExponentPushToken[stale-token]",
					attemptCount: 1,
					createdAt: now,
					updatedAt: now,
				},
			);
			return { deliveryId: notificationDeliveryId, deviceId: pushDeviceId };
		});

		await t.mutation(internal.notifications.recordPushDeliveryResult, {
			deliveryId,
			pushDeviceId: deviceId,
			status: "failed",
			error: "DeviceNotRegistered",
			disableDevice: true,
		});

		await t.run(async (ctx) => {
			expect(await ctx.db.get(deviceId)).toMatchObject({
				enabled: false,
				disabledReason: "DeviceNotRegistered",
			});
			expect(await ctx.db.get(deliveryId)).toMatchObject({
				status: "failed",
				error: "DeviceNotRegistered",
			});
		});
	});

	test("failed push delivery keeps devices enabled for provider configuration errors", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_230_925_000;
		const { householdId, ownerId } = await seedHousehold(t, now);
		const { deliveryId, deviceId } = await t.run(async (ctx) => {
			const pushDeviceId = await ctx.db.insert("pushDevices", {
				userId: ownerId,
				token: "ExponentPushToken[valid-token]",
				platform: "ios",
				enabled: true,
				lastRegisteredAt: now,
				createdAt: now,
				updatedAt: now,
			});
			const eventId = await ctx.db.insert("notificationEvents", {
				type: "dueReminder",
				status: "sent",
				idempotencyKey: `dueReminder:${householdId}:${ownerId}:credentials`,
				transactional: false,
				householdId,
				userId: ownerId,
				metadata: {},
				createdAt: now,
				updatedAt: now,
			});
			const notificationDeliveryId = await ctx.db.insert(
				"notificationDeliveries",
				{
					notificationEventId: eventId,
					recipientUserId: ownerId,
					channel: "push",
					status: "queued",
					pushDeviceId,
					recipientPushToken: "ExponentPushToken[valid-token]",
					attemptCount: 1,
					createdAt: now,
					updatedAt: now,
				},
			);
			return { deliveryId: notificationDeliveryId, deviceId: pushDeviceId };
		});

		await t.mutation(internal.notifications.recordPushDeliveryResult, {
			deliveryId,
			pushDeviceId: deviceId,
			status: "failed",
			error: "InvalidCredentials",
			disableDevice: false,
		});

		await t.run(async (ctx) => {
			expect(await ctx.db.get(deviceId)).toMatchObject({
				enabled: true,
			});
			expect(await ctx.db.get(deliveryId)).toMatchObject({
				status: "failed",
				error: "InvalidCredentials",
			});
		});
	});

	test("queues a test push notification for the signed-in user", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_230_950_000;
		const { householdId, ownerId } = await seedHousehold(t, now);
		const authed = t.withIdentity({
			subject: `${ownerId}|test-session`,
			tokenIdentifier: `test|${ownerId}`,
		});

		await t.run(async (ctx) => {
			await ctx.db.insert("notificationPrefs", {
				householdId,
				userId: ownerId,
				emailEnabled: true,
				pushEnabled: true,
				digestEnabled: true,
				dueSoonEnabled: true,
				ingestionReceiptEnabled: true,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("pushDevices", {
				userId: ownerId,
				token: "ExponentPushToken[test-token]",
				platform: "ios",
				enabled: true,
				lastRegisteredAt: now,
				createdAt: now,
				updatedAt: now,
			});
		});

		await expect(
			authed.mutation(api.notifications.sendTestPushNotification, {}),
		).resolves.toMatchObject({ queued: 1 });

		await t.run(async (ctx) => {
			const [event] = await ctx.db
				.query("notificationEvents")
				.withIndex("by_userId", (q) => q.eq("userId", ownerId))
				.filter((q) => q.eq(q.field("type"), "testPush"))
				.take(1);
			expect(event).toMatchObject({
				type: "testPush",
				status: "sent",
				userId: ownerId,
			});
			const deliveries = await ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", event._id),
				)
				.collect();
			expect(deliveries).toContainEqual(
				expect.objectContaining({
					channel: "push",
					recipientUserId: ownerId,
					recipientPushToken: "ExponentPushToken[test-token]",
					status: "queued",
				}),
			);
			expect(deliveries.some((delivery) => delivery.channel === "email")).toBe(
				false,
			);
		});
	});

	test("records external delivery status updates for provider callbacks", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_231_000_000;
		const { householdId, ownerId } = await seedHousehold(t, now);
		const eventId = await t.mutation(internal.notifications.enqueue, {
			type: "welcome",
			idempotencyKey: `welcome:${ownerId}`,
			householdId,
			userId: ownerId,
			metadata: { firstName: "Owner" },
		});

		await t.mutation(internal.notifications.recordDelivery, {
			notificationEventId: eventId,
			recipientEmail: "owner@example.com",
			status: "sent",
			providerMessageId: "provider-123",
		});

		await t.run(async (ctx) => {
			const deliveries = await ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", eventId),
				)
				.collect();
			expect(deliveries).toMatchObject([
				{
					recipientEmail: "owner@example.com",
					status: "sent",
					providerMessageId: "provider-123",
				},
			]);
			expect(deliveries[0].sentAt).toBeTypeOf("number");
		});
	});

	test("enqueueDueReminderDigests groups due items by owner and household owners", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-05-18T08:00:00.000Z"));
		const t = convexTest(schema, modules);
		const now = Date.now();
		const { householdId, ownerId, memberId } = await seedHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("items", {
				householdId,
				ownerUserId: memberId,
				status: "active",
				actionability: "action",
				type: "form",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Return camp form",
				dueAt: now,
				visiblePrimaryDateAt: now,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("items", {
				householdId,
				status: "new",
				actionability: "action",
				type: "payment",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Pay lunch invoice",
				dueAt: now + 86_400_000,
				visiblePrimaryDateAt: now + 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("items", {
				householdId,
				status: "active",
				actionability: "fyi",
				type: "event",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "FYI assembly",
				dueAt: now,
				visiblePrimaryDateAt: now,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.mutation(internal.notifications.enqueueDueReminderDigests, {});

		await t.run(async (ctx) => {
			const events = await ctx.db
				.query("notificationEvents")
				.withIndex("by_type_and_status", (q) =>
					q.eq("type", "dueReminder").eq("status", "pending"),
				)
				.collect();
			expect(events).toHaveLength(2);
			const byUser = new Map(events.map((event) => [event.userId, event]));
			expect(byUser.get(memberId)?.metadata.itemTitles).toEqual([
				"Return camp form",
			]);
			expect(byUser.get(ownerId)?.metadata.itemTitles).toEqual([
				"Pay lunch invoice",
			]);
		});
	});

	test("enqueueWeeklyDigests sends Monday morning summaries to active members", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-05-18T08:00:00.000Z"));
		const t = convexTest(schema, modules);
		const now = Date.now();
		const { householdId, ownerId, memberId } = await seedHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("items", {
				householdId,
				status: "active",
				actionability: "action",
				type: "event",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Sports day",
				startAt: now + 2 * 86_400_000,
				visiblePrimaryDateAt: now + 2 * 86_400_000,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("items", {
				householdId,
				status: "dismissed",
				actionability: "action",
				type: "task",
				origin: "manual",
				changeState: "none",
				needsReview: false,
				title: "Hidden task",
				visiblePrimaryDateAt: now,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.mutation(internal.notifications.enqueueWeeklyDigests, {});

		await t.run(async (ctx) => {
			const events = await ctx.db
				.query("notificationEvents")
				.withIndex("by_type_and_status", (q) =>
					q.eq("type", "weeklyDigest").eq("status", "pending"),
				)
				.collect();
			expect(events.map((event) => event.userId).sort()).toEqual(
				[ownerId, memberId].sort(),
			);
			for (const event of events) {
				expect(event.metadata.itemTitles).toEqual(["Sports day"]);
			}
		});
	});

	test("due reminders skip hours other than the default when no hour is set", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-05-18T10:00:00.000Z"));
		const t = convexTest(schema, modules);
		const now = Date.now();
		const { householdId, memberId } = await seedHousehold(t, now);
		await seedDueItem(t, {
			householdId,
			ownerUserId: memberId,
			title: "Return camp form",
			dueAt: now,
			now,
		});

		await t.mutation(internal.notifications.enqueueDueReminderDigests, {});

		await t.run(async (ctx) => {
			const events = await ctx.db
				.query("notificationEvents")
				.withIndex("by_type_and_status", (q) =>
					q.eq("type", "dueReminder").eq("status", "pending"),
				)
				.collect();
			expect(events).toHaveLength(0);
		});
	});

	test("due reminders honor a custom per-member reminder hour", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-05-18T20:00:00.000Z"));
		const t = convexTest(schema, modules);
		const now = Date.now();
		const { householdId, ownerId, memberId } = await seedHousehold(t, now);
		await seedPrefs(t, {
			householdId,
			userId: memberId,
			now,
			reminderHour: 20,
		});
		await seedDueItem(t, {
			householdId,
			ownerUserId: memberId,
			title: "Return camp form",
			dueAt: now,
			now,
		});
		// Unowned item routes to household owners, who are still on the 8 AM default.
		await seedDueItem(t, {
			householdId,
			title: "Pay lunch invoice",
			dueAt: now,
			now,
		});

		await t.mutation(internal.notifications.enqueueDueReminderDigests, {});

		await t.run(async (ctx) => {
			const events = await ctx.db
				.query("notificationEvents")
				.withIndex("by_type_and_status", (q) =>
					q.eq("type", "dueReminder").eq("status", "pending"),
				)
				.collect();
			expect(events).toHaveLength(1);
			expect(events[0].userId).toBe(memberId);
			expect(events[0].metadata.itemTitles).toEqual(["Return camp form"]);
			expect(ownerId).not.toBe(memberId);
		});
	});

	test("mixed reminder hours fire independently without double-sending", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-05-18T08:00:00.000Z"));
		const t = convexTest(schema, modules);
		const now = Date.now();
		const { householdId, ownerId, memberId } = await seedHousehold(t, now);
		await seedPrefs(t, {
			householdId,
			userId: memberId,
			now,
			reminderHour: 20,
		});
		await seedDueItem(t, {
			householdId,
			ownerUserId: memberId,
			title: "Return camp form",
			dueAt: now,
			now,
		});
		await seedDueItem(t, {
			householdId,
			title: "Pay lunch invoice",
			dueAt: now,
			now,
		});

		await t.mutation(internal.notifications.enqueueDueReminderDigests, {});

		await t.run(async (ctx) => {
			const events = await ctx.db
				.query("notificationEvents")
				.withIndex("by_type_and_status", (q) =>
					q.eq("type", "dueReminder").eq("status", "pending"),
				)
				.collect();
			expect(events).toHaveLength(1);
			expect(events[0].userId).toBe(ownerId);
		});

		vi.setSystemTime(new Date("2026-05-18T20:00:00.000Z"));
		await t.mutation(internal.notifications.enqueueDueReminderDigests, {});
		// Re-running at the same hour must not duplicate the member's event.
		await t.mutation(internal.notifications.enqueueDueReminderDigests, {});

		await t.run(async (ctx) => {
			const events = await ctx.db
				.query("notificationEvents")
				.withIndex("by_type_and_status", (q) =>
					q.eq("type", "dueReminder").eq("status", "pending"),
				)
				.collect();
			expect(events).toHaveLength(2);
			const userIds = events.map((event) => event.userId).sort();
			expect(userIds).toEqual([ownerId, memberId].sort());
		});
	});

	test("changing the reminder hour after the daily send does not resend", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-05-18T08:00:00.000Z"));
		const t = convexTest(schema, modules);
		const now = Date.now();
		const { householdId, ownerId, memberId } = await seedHousehold(t, now);
		await seedDueItem(t, {
			householdId,
			ownerUserId: memberId,
			title: "Return camp form",
			dueAt: now,
			now,
		});

		await t.mutation(internal.notifications.enqueueDueReminderDigests, {});
		await seedPrefs(t, {
			householdId,
			userId: memberId,
			now,
			reminderHour: 20,
		});
		vi.setSystemTime(new Date("2026-05-18T20:00:00.000Z"));
		await t.mutation(internal.notifications.enqueueDueReminderDigests, {});

		await t.run(async (ctx) => {
			const events = await ctx.db
				.query("notificationEvents")
				.withIndex("by_type_and_status", (q) =>
					q.eq("type", "dueReminder").eq("status", "pending"),
				)
				.collect();
			expect(events).toHaveLength(1);
			expect(events[0].userId).toBe(memberId);
			expect(ownerId).not.toBe(memberId);
		});
	});

	test("weekly digest follows the member's reminder hour", async () => {
		vi.useFakeTimers();
		// 2026-05-18 is a Monday.
		vi.setSystemTime(new Date("2026-05-18T20:00:00.000Z"));
		const t = convexTest(schema, modules);
		const now = Date.now();
		const { householdId, memberId } = await seedHousehold(t, now);
		await seedPrefs(t, {
			householdId,
			userId: memberId,
			now,
			reminderHour: 20,
		});
		await seedDueItem(t, {
			householdId,
			ownerUserId: memberId,
			title: "Sports day",
			dueAt: now + 2 * 86_400_000,
			now,
		});

		await t.mutation(internal.notifications.enqueueWeeklyDigests, {});

		await t.run(async (ctx) => {
			const events = await ctx.db
				.query("notificationEvents")
				.withIndex("by_type_and_status", (q) =>
					q.eq("type", "weeklyDigest").eq("status", "pending"),
				)
				.collect();
			expect(events).toHaveLength(1);
			expect(events[0].userId).toBe(memberId);
		});

		// Not Monday: nothing fires even at the member's hour.
		vi.setSystemTime(new Date("2026-05-19T20:00:00.000Z"));
		await t.mutation(internal.notifications.enqueueWeeklyDigests, {});
		await t.run(async (ctx) => {
			const events = await ctx.db
				.query("notificationEvents")
				.withIndex("by_type_and_status", (q) =>
					q.eq("type", "weeklyDigest").eq("status", "pending"),
				)
				.collect();
			expect(events).toHaveLength(1);
		});
	});

	test("updateCurrentPreferences validates and persists the reminder hour", async () => {
		const t = convexTest(schema, modules);
		const now = 1_711_240_000_000;
		const { ownerId } = await seedHousehold(t, now);
		const authed = t.withIdentity({
			subject: `${ownerId}|test-session`,
			tokenIdentifier: `test|${ownerId}`,
		});

		await expect(
			authed.mutation(api.notifications.updateCurrentPreferences, {
				reminderHour: 24,
			}),
		).rejects.toThrow("reminderHour must be an integer between 0 and 23");
		await expect(
			authed.mutation(api.notifications.updateCurrentPreferences, {
				reminderHour: 7.5,
			}),
		).rejects.toThrow("reminderHour must be an integer between 0 and 23");

		await authed.mutation(api.notifications.updateCurrentPreferences, {
			reminderHour: 20,
		});
		await expect(
			authed.query(api.notifications.getCurrentPreferences, {}),
		).resolves.toMatchObject({ reminderHour: 20 });

		// An old-client call without reminderHour must not clobber the stored value.
		await authed.mutation(api.notifications.updateCurrentPreferences, {
			dueSoonEnabled: false,
		});
		await expect(
			authed.query(api.notifications.getCurrentPreferences, {}),
		).resolves.toMatchObject({ reminderHour: 20, dueSoonEnabled: false });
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
