/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

function asUserIdentity(userId: Id<"users">) {
	return {
		subject: `${userId}|test-session`,
		tokenIdentifier: `test|${userId}`,
	};
}

async function seedHouseholdInvite() {
	const t = convexTest(schema, modules);
	const now = Date.now();

	const seeded = await t.run(async (ctx) => {
		const ownerId = await ctx.db.insert("users", {
			name: "Alex Owner",
			email: "alex@example.com",
			tokenIdentifier: "test|owner",
			createdAt: now,
			updatedAt: now,
		});
		const inviteeId = await ctx.db.insert("users", {
			email: "partner@example.com",
			tokenIdentifier: "test|invitee",
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Oak House",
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
		const inviteId = await ctx.db.insert("invites", {
			householdId,
			email: "partner@example.com",
			token: "invite-token",
			role: "member",
			status: "pending",
			createdBy: ownerId,
			createdAt: now,
			expiresAt: now + 86_400_000,
		});

		return { ownerId, inviteeId, householdId, inviteId, now };
	});

	return { t, seeded };
}

describe("invites", () => {
	test("getInviteInfo returns preview context for active invites", async () => {
		const { t } = await seedHouseholdInvite();

		const inviteInfo = await t.query(api.invites.getInviteInfo, {
			token: "invite-token",
		});

		expect(inviteInfo).toMatchObject({
			status: "pending",
			householdName: "Oak House",
			inviterName: "Alex Owner",
			role: "member",
			email: "partner@example.com",
		});
	});

	test("listPendingInvites only returns active pending invites", async () => {
		const { t, seeded } = await seedHouseholdInvite();

		await t.run(async (ctx) => {
			await ctx.db.insert("invites", {
				householdId: seeded.householdId,
				email: "expired@example.com",
				token: "expired-token",
				role: "member",
				status: "pending",
				createdBy: seeded.ownerId,
				createdAt: seeded.now,
				expiresAt: seeded.now - 1_000,
			});
		});

		const invites = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.invites.listPendingInvites, {
				householdId: seeded.householdId,
			});

		expect(invites).toHaveLength(1);
		expect(invites[0]).toMatchObject({
			inviteId: seeded.inviteId,
			email: "partner@example.com",
			token: "invite-token",
		});
	});

	test("acceptInvite adds the member, updates the profile, and marks the invite accepted", async () => {
		const { t, seeded } = await seedHouseholdInvite();

		const householdId = await t
			.withIdentity(asUserIdentity(seeded.inviteeId))
			.mutation(api.invites.acceptInvite, {
				token: "invite-token",
				displayName: "Taylor Partner",
			});

		expect(householdId).toBe(seeded.householdId);

		await t.run(async (ctx) => {
			const invite = await ctx.db.get(seeded.inviteId);
			const membership = await ctx.db
				.query("householdMembers")
				.withIndex("by_householdId_and_userId", (q) =>
					q
						.eq("householdId", seeded.householdId)
						.eq("userId", seeded.inviteeId),
				)
				.unique();
			const user = await ctx.db.get(seeded.inviteeId);

			expect(invite).toMatchObject({
				status: "accepted",
				acceptedByUserId: seeded.inviteeId,
			});
			expect(membership).toMatchObject({
				role: "member",
				status: "active",
			});
			expect(user?.name).toBe("Taylor Partner");
		});
	});

	test("acceptInvite expires stale pending invites with a readable error", async () => {
		const { t, seeded } = await seedHouseholdInvite();

		await t.run(async (ctx) => {
			await ctx.db.patch(seeded.inviteId, {
				expiresAt: seeded.now - 1_000,
			});
		});

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.inviteeId))
				.mutation(api.invites.acceptInvite, {
					token: "invite-token",
				}),
		).rejects.toThrow(
			"This invite has expired. Ask the household owner to send a new one.",
		);
	});
});
