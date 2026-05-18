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
			timezone: "Asia/Singapore",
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

		const prepared = await t.mutation(api.invites.prepareInviteRedirect, {
			token: "invite-token",
		});
		expect(prepared).toMatchObject({
			status: "pending",
		});
		const inviteInfo = await t.query(api.invites.getInviteInfoFromHandoff, {
			inviteHandoffId: prepared.inviteHandoffId!,
		});

		expect(inviteInfo).toMatchObject({
			status: "pending",
			householdName: "Oak House",
			inviterName: "Alex Owner",
			role: "member",
			email: "partner@example.com",
		});
	});

	test("prepareInviteRedirect keeps the handoff alive until the invite expires", async () => {
		const { t, seeded } = await seedHouseholdInvite();

		const prepared = await t.mutation(api.invites.prepareInviteRedirect, {
			token: "invite-token",
		});

		await t.run(async (ctx) => {
			const handoff = await ctx.db
				.query("inviteHandoffs")
				.withIndex("by_handoffId", (q) =>
					q.eq("handoffId", prepared.inviteHandoffId!),
				)
				.unique();

			expect(handoff).toMatchObject({
				inviteId: seeded.inviteId,
				expiresAt: seeded.now + 86_400_000,
			});
		});
	});

	test("prepareInviteRedirect reports missing and terminal invite states without creating a handoff", async () => {
		const { t, seeded } = await seedHouseholdInvite();

		expect(
			await t.mutation(api.invites.prepareInviteRedirect, {
				token: "missing-token",
			}),
		).toEqual({ status: "missing" });

		await t.run(async (ctx) => {
			await ctx.db.patch(seeded.inviteId, { status: "revoked" });
		});
		expect(
			await t.mutation(api.invites.prepareInviteRedirect, {
				token: "invite-token",
			}),
		).toEqual({ status: "revoked" });

		await t.run(async (ctx) => {
			const handoffs = await ctx.db
				.query("inviteHandoffs")
				.withIndex("by_inviteId", (q) => q.eq("inviteId", seeded.inviteId))
				.collect();
			expect(handoffs).toHaveLength(0);
		});
	});

	test("getInviteInfoFromHandoff hides stale handoffs", async () => {
		const { t } = await seedHouseholdInvite();
		const prepared = await t.mutation(api.invites.prepareInviteRedirect, {
			token: "invite-token",
		});

		await t.run(async (ctx) => {
			const handoff = await ctx.db
				.query("inviteHandoffs")
				.withIndex("by_handoffId", (q) =>
					q.eq("handoffId", prepared.inviteHandoffId!),
				)
				.unique();
			expect(handoff).not.toBeNull();
			if (handoff) {
				await ctx.db.patch(handoff._id, { expiresAt: Date.now() - 1_000 });
			}
		});

		await expect(
			t.query(api.invites.getInviteInfoFromHandoff, {
				inviteHandoffId: prepared.inviteHandoffId!,
			}),
		).resolves.toEqual({ status: "missing" });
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
		});
	});

	test("listPendingInvites is owner-only", async () => {
		const { t, seeded } = await seedHouseholdInvite();

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.inviteeId))
				.query(api.invites.listPendingInvites, {
					householdId: seeded.householdId,
				}),
		).rejects.toThrow("Not a member of this household");
	});

	test("sendInvite blocks duplicate active invites after normalizing email", async () => {
		const { t, seeded } = await seedHouseholdInvite();

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.ownerId))
				.mutation(api.invites.sendInvite, {
					householdId: seeded.householdId,
					email: "  Partner@Example.com  ",
					role: "member",
				}),
		).rejects.toThrow("An active invite already exists for this email");
	});

	test("acceptInvite adds the member, updates the profile, and marks the invite accepted", async () => {
		const { t, seeded } = await seedHouseholdInvite();
		const prepared = await t.mutation(api.invites.prepareInviteRedirect, {
			token: "invite-token",
		});

		const householdId = await t
			.withIdentity(asUserIdentity(seeded.inviteeId))
			.mutation(api.invites.acceptInvite, {
				inviteHandoffId: prepared.inviteHandoffId!,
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

	test("acceptInvite requires authentication", async () => {
		const { t } = await seedHouseholdInvite();
		const prepared = await t.mutation(api.invites.prepareInviteRedirect, {
			token: "invite-token",
		});

		await expect(
			t.mutation(api.invites.acceptInvite, {
				inviteHandoffId: prepared.inviteHandoffId!,
				displayName: "Taylor Partner",
			}),
		).rejects.toThrow("Not authenticated");
	});

	test("acceptInvite rejects revoked invites without adding a household member", async () => {
		const { t, seeded } = await seedHouseholdInvite();
		const prepared = await t.mutation(api.invites.prepareInviteRedirect, {
			token: "invite-token",
		});
		await t.run(async (ctx) => {
			await ctx.db.patch(seeded.inviteId, { status: "revoked" });
		});

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.inviteeId))
				.mutation(api.invites.acceptInvite, {
					inviteHandoffId: prepared.inviteHandoffId!,
					displayName: "Taylor Partner",
				}),
		).rejects.toThrow(
			"This invite is no longer active. Ask the household owner to send a new one.",
		);

		await t.run(async (ctx) => {
			const membership = await ctx.db
				.query("householdMembers")
				.withIndex("by_householdId_and_userId", (q) =>
					q
						.eq("householdId", seeded.householdId)
						.eq("userId", seeded.inviteeId),
				)
				.unique();
			expect(membership).toBeNull();
		});
	});

	test("acceptInvite is single-use after a successful join", async () => {
		const { t, seeded } = await seedHouseholdInvite();
		const prepared = await t.mutation(api.invites.prepareInviteRedirect, {
			token: "invite-token",
		});

		await t
			.withIdentity(asUserIdentity(seeded.inviteeId))
			.mutation(api.invites.acceptInvite, {
				inviteHandoffId: prepared.inviteHandoffId!,
				displayName: "Taylor Partner",
			});

		await expect(
			t.mutation(api.invites.prepareInviteRedirect, {
				token: "invite-token",
			}),
		).resolves.toEqual({ status: "accepted" });
		await expect(
			t
				.withIdentity(asUserIdentity(seeded.inviteeId))
				.mutation(api.invites.acceptInvite, {
					inviteHandoffId: prepared.inviteHandoffId!,
					displayName: "Taylor Partner",
				}),
		).rejects.toThrow(
			"This invite link is no longer active. Reopen the invite email and try again.",
		);
	});

	test("acceptInvite expires stale pending invites with a readable error", async () => {
		const { t, seeded } = await seedHouseholdInvite();

		await t.run(async (ctx) => {
			await ctx.db.patch(seeded.inviteId, {
				expiresAt: seeded.now - 1_000,
			});
		});
		const prepared = await t.mutation(api.invites.prepareInviteRedirect, {
			token: "invite-token",
		});
		expect(prepared).toEqual({
			status: "expired",
		});
	});
});
