import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { generateForwardingAddress } from "./forwarding";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

afterEach(() => {
	vi.unstubAllEnvs();
});

async function seedHousehold() {
	const t = convexTest(schema, modules);
	const now = 1_712_500_000_000;
	const seeded = await t.run(async (ctx) => {
		const ownerId = await ctx.db.insert("users", {
			name: "Alex Owner",
			email: "alex@example.com",
			tokenIdentifier: "test|forwarding-owner",
			createdAt: now,
			updatedAt: now,
		});
		const outsiderId = await ctx.db.insert("users", {
			name: "Outside User",
			tokenIdentifier: "test|forwarding-outsider",
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Oak & École House!",
			timezone: "Asia/Singapore",
			createdBy: ownerId,
			createdAt: now,
			updatedAt: now,
		});
		await ctx.db.insert("householdMembers", {
			householdId,
			userId: ownerId,
			userName: "Alex Owner",
			userEmail: "alex@example.com",
			role: "owner",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});

		return { householdId, ownerId, outsiderId, now };
	});

	return { t, seeded };
}

describe("forwarding", () => {
	test("generates slugged forwarding addresses on the configured inbound domain", () => {
		vi.stubEnv("INBOUND_EMAIL_DOMAIN", "inbound.example.test");

		expect(generateForwardingAddress("Oak & École House!")).toMatch(
			/^oak-ecole-house-[a-z0-9]{6}@inbound\.example\.test$/,
		);
		expect(generateForwardingAddress("!!!")).toMatch(
			/^household-[a-z0-9]{6}@inbound\.example\.test$/,
		);
	});

	test("returns the current household forwarding inbox and enforces membership", async () => {
		const { t, seeded } = await seedHousehold();
		const sourceId = await t.run(async (ctx) =>
			ctx.db.insert("sources", {
				householdId: seeded.householdId,
				kind: "forwardingEmail",
				status: "error",
				label: "Forwarding Email",
				connectionEmail: "oak@inbox.solenne.test",
				forwardingAddress: "oak@inbox.solenne.test",
				lastReceivedAt: seeded.now + 1,
				lastError: "Mailbox bounced",
				lastErrorAt: seeded.now + 2,
				createdAt: seeded.now,
				updatedAt: seeded.now,
			}),
		);

		const inbox = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.forwarding.getCurrentHouseholdForwardingInbox, {
				householdId: seeded.householdId,
			});

		expect(inbox).toEqual({
			status: "error",
			sourceId,
			forwardingAddress: "oak@inbox.solenne.test",
			lastReceivedAt: seeded.now + 1,
			lastError: "Mailbox bounced",
			lastErrorAt: seeded.now + 2,
		});
		await expect(
			t
				.withIdentity(asUserIdentity(seeded.outsiderId))
				.query(api.forwarding.getCurrentHouseholdForwardingInbox, {
					householdId: seeded.householdId,
				}),
		).rejects.toThrow("Not a member of this household");
	});

	test("patches forwarding source state only for forwarding inbox sources", async () => {
		const { t, seeded } = await seedHousehold();
		const sourceIds = await t.run(async (ctx) => {
			const forwardingSourceId = await ctx.db.insert("sources", {
				householdId: seeded.householdId,
				kind: "forwardingEmail",
				status: "active",
				forwardingAddress: "oak@inbox.solenne.test",
				createdAt: seeded.now,
				updatedAt: seeded.now,
			});
			const manualSourceId = await ctx.db.insert("sources", {
				householdId: seeded.householdId,
				kind: "manual",
				status: "active",
				createdAt: seeded.now,
				updatedAt: seeded.now,
			});
			return { forwardingSourceId, manualSourceId };
		});

		await t.mutation(internal.forwarding.patchForwardingSourceState, {
			sourceId: sourceIds.forwardingSourceId,
			status: "error",
			lastReceivedAt: seeded.now + 10,
			lastError: "Parsing failed",
			lastErrorAt: seeded.now + 20,
			nowTs: seeded.now + 30,
		});
		await expect(
			t.mutation(internal.forwarding.patchForwardingSourceState, {
				sourceId: sourceIds.manualSourceId,
				status: "error",
				nowTs: seeded.now + 40,
			}),
		).rejects.toThrow("Source is not a forwarding inbox");

		await t.run(async (ctx) => {
			const source = await ctx.db.get(sourceIds.forwardingSourceId);
			expect(source).toMatchObject({
				status: "error",
				lastReceivedAt: seeded.now + 10,
				lastError: "Parsing failed",
				lastErrorAt: seeded.now + 20,
				updatedAt: seeded.now + 30,
			});
		});
	});

	test("looks up forwarding sources by id and forwarding address", async () => {
		const { t, seeded } = await seedHousehold();
		const sourceId = await t.run(async (ctx) =>
			ctx.db.insert("sources", {
				householdId: seeded.householdId,
				kind: "forwardingEmail",
				status: "active",
				forwardingAddress: "oak@inbox.solenne.test",
				createdAt: seeded.now,
				updatedAt: seeded.now,
			}),
		);

		await expect(
			t.query(internal.forwarding.getSourceByForwardingAddress, {
				forwardingAddress: "oak@inbox.solenne.test",
			}),
		).resolves.toMatchObject({
			_id: sourceId,
			householdId: seeded.householdId,
		});
		await expect(
			t.query(internal.forwarding.getSourceByForwardingAddress, {
				forwardingAddress: "missing@inbox.solenne.test",
			}),
		).resolves.toBeNull();
		await expect(
			t.query(internal.forwarding.getSourceById, { sourceId }),
		).resolves.toMatchObject({
			forwardingAddress: "oak@inbox.solenne.test",
		});
	});

	test("rejects forwarded messages for missing or mismatched sources", async () => {
		const { t, seeded } = await seedHousehold();
		const sourceIds = await t.run(async (ctx) => {
			const forwardingSourceId = await ctx.db.insert("sources", {
				householdId: seeded.householdId,
				kind: "forwardingEmail",
				status: "active",
				forwardingAddress: "oak@inbox.solenne.test",
				createdAt: seeded.now,
				updatedAt: seeded.now,
			});
			const otherHouseholdId = await ctx.db.insert("households", {
				name: "Other Home",
				timezone: "UTC",
				createdBy: seeded.ownerId,
				createdAt: seeded.now,
				updatedAt: seeded.now,
			});
			return { forwardingSourceId, otherHouseholdId };
		});
		const args = {
			householdId: sourceIds.otherHouseholdId,
			sourceId: sourceIds.forwardingSourceId,
			externalMessageId: "provider-message-1",
			contentTruncated: false,
			hasAttachments: false,
			attachmentCount: 0,
			attachmentDescriptors: [],
			receivedAt: seeded.now,
		};

		await expect(
			t.mutation(internal.forwarding.upsertForwardedMessage, args),
		).rejects.toThrow("Source does not belong to the specified household");
	});

	test("upserts forwarded messages idempotently and caps attachment descriptors", async () => {
		const { t, seeded } = await seedHousehold();
		const sourceId = await t.run(async (ctx) =>
			ctx.db.insert("sources", {
				householdId: seeded.householdId,
				kind: "forwardingEmail",
				status: "active",
				forwardingAddress: "oak@inbox.solenne.test",
				createdAt: seeded.now,
				updatedAt: seeded.now,
			}),
		);
		const attachmentDescriptors = Array.from({ length: 30 }, (_, index) => ({
			providerAttachmentId: `attachment-${index}`,
			filename: `file-${index}.pdf`,
		}));

		const firstMessageId = await t.mutation(
			internal.forwarding.upsertForwardedMessage,
			{
				householdId: seeded.householdId,
				sourceId,
				subject: "Original subject",
				fromName: "School Office",
				fromAddress: "school@example.com",
				replyToAddress: "reply@example.com",
				toAddresses: ["oak@inbox.solenne.test"],
				ccAddresses: ["parent@example.com"],
				externalMessageId: "provider-message-1",
				externalThreadId: "thread-1",
				snippet: "Bring forms",
				normalizedText: "Please bring the forms.",
				normalizedHtml: "<p>Please bring the forms.</p>",
				contentTruncated: false,
				hasAttachments: true,
				attachmentCount: 30,
				attachmentDescriptors,
				sentAt: seeded.now - 1_000,
				sentAtOffsetMinutes: 480,
				receivedAt: seeded.now,
				receivedAtOffsetMinutes: 480,
				processedAt: seeded.now + 1_000,
			},
		);
		const secondMessageId = await t.mutation(
			internal.forwarding.upsertForwardedMessage,
			{
				householdId: seeded.householdId,
				sourceId,
				subject: "Updated subject",
				externalMessageId: "provider-message-1",
				contentTruncated: true,
				hasAttachments: false,
				attachmentCount: 0,
				attachmentDescriptors: [],
				receivedAt: seeded.now + 2_000,
			},
		);

		expect(secondMessageId).toBe(firstMessageId);
		await t.run(async (ctx) => {
			const message = await ctx.db.get(firstMessageId);
			expect(message).toMatchObject({
				subject: "Updated subject",
				status: "received",
				contentTruncated: true,
				hasAttachments: false,
				attachmentCount: 0,
			});
			expect(message?.attachmentDescriptors).toHaveLength(0);
		});
	});

	test("records inbound skips idempotently for Solenne-originated messages", async () => {
		const { t, seeded } = await seedHousehold();
		const sourceId = await t.run(async (ctx) =>
			ctx.db.insert("sources", {
				householdId: seeded.householdId,
				kind: "forwardingEmail",
				status: "active",
				forwardingAddress: "oak@inbox.solenne.test",
				createdAt: seeded.now,
				updatedAt: seeded.now,
			}),
		);

		await t.mutation(internal.forwarding.recordInboundEmailSkip, {
			householdId: seeded.householdId,
			sourceId,
			externalMessageId: "solenne-message-1",
			reason: "solenne_sender",
			fromAddress: "no-reply@solenne.life",
			replyToAddress: "support@solenne.life",
			subject: "Solenne reminder",
			receivedAt: seeded.now,
		});
		await t.mutation(internal.forwarding.recordInboundEmailSkip, {
			householdId: seeded.householdId,
			sourceId,
			externalMessageId: "solenne-message-1",
			reason: "solenne_sender",
			fromAddress: "no-reply@solenne.life",
			subject: "Updated reminder",
			receivedAt: seeded.now + 1,
		});

		await t.run(async (ctx) => {
			const skips = await ctx.db
				.query("inboundEmailSkips")
				.withIndex("by_sourceId_and_externalMessageId", (q) =>
					q
						.eq("sourceId", sourceId)
						.eq("externalMessageId", "solenne-message-1"),
				)
				.collect();
			expect(skips).toHaveLength(1);
			expect(skips[0]).toMatchObject({
				subject: "Updated reminder",
				receivedAt: seeded.now + 1,
			});
		});
	});
});
