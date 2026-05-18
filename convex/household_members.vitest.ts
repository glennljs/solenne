import { register as registerMigrationsComponent } from "@convex-dev/migrations/test";
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

describe("household members", () => {
	test("getMembers returns raw memberships for household members", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_390_000_000;

		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Alex Owner",
				email: "alex@example.com",
				tokenIdentifier: "test|owner-raw-members",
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
				userName: "Alex Owner",
				userEmail: "alex@example.com",
				role: "owner",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});

			return { householdId, ownerId };
		});

		const members = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.household_members.getMembers, {
				householdId: seeded.householdId,
			});

		expect(members).toMatchObject([
			{
				householdId: seeded.householdId,
				userId: seeded.ownerId,
				role: "owner",
				status: "active",
			},
		]);
	});

	test("getMembersWithUsers returns denormalized member profiles", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_400_000_000;

		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Alex Owner",
				email: "alex@example.com",
				tokenIdentifier: "test|owner",
				createdAt: now,
				updatedAt: now,
			});
			const memberId = await ctx.db.insert("users", {
				name: "Taylor Partner",
				email: "partner@example.com",
				tokenIdentifier: "test|member",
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
				userName: "Alex Owner",
				userEmail: "alex@example.com",
				role: "owner",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});
			await ctx.db.insert("householdMembers", {
				householdId,
				userId: memberId,
				userName: "Taylor Partner",
				userEmail: "partner@example.com",
				role: "member",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});

			return { householdId, ownerId };
		});

		const members = await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.query(api.household_members.getMembersWithUsers, {
				householdId: seeded.householdId,
			});

		expect(members).toMatchObject([
			{
				user: {
					_id: seeded.ownerId,
					email: "alex@example.com",
					name: "Alex Owner",
				},
			},
			{
				user: {
					email: "partner@example.com",
					name: "Taylor Partner",
				},
			},
		]);
	});

	test("backfills denormalized member profiles for existing memberships", async () => {
		const t = convexTest(schema, modules);
		registerMigrationsComponent(t);
		const now = 1_712_400_000_000;

		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Alex Owner",
				email: "alex@example.com",
				tokenIdentifier: "test|owner",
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
			const membershipId = await ctx.db.insert("householdMembers", {
				householdId,
				userId: ownerId,
				role: "owner",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});

			return { membershipId };
		});

		await t.mutation(internal.migrations.runBackfillHouseholdMemberProfiles, {
			batchSize: 10,
		});

		await t.run(async (ctx) => {
			expect(await ctx.db.get(seeded.membershipId)).toMatchObject({
				userEmail: "alex@example.com",
				userName: "Alex Owner",
			});
		});
	});

	test("removeMember is owner-only and cannot remove the caller", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_410_000_000;

		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Alex Owner",
				tokenIdentifier: "test|owner-remove-member",
				createdAt: now,
				updatedAt: now,
			});
			const memberId = await ctx.db.insert("users", {
				name: "Taylor Partner",
				tokenIdentifier: "test|member-remove-member",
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
			await ctx.db.insert("householdMembers", {
				householdId,
				userId: memberId,
				role: "member",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});

			return { householdId, ownerId, memberId };
		});

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.memberId))
				.mutation(api.household_members.removeMember, {
					householdId: seeded.householdId,
					targetUserId: seeded.ownerId,
				}),
		).rejects.toThrow("Owner access required");

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.ownerId))
				.mutation(api.household_members.removeMember, {
					householdId: seeded.householdId,
					targetUserId: seeded.ownerId,
				}),
		).rejects.toThrow("Cannot remove yourself as owner");

		await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.mutation(api.household_members.removeMember, {
				householdId: seeded.householdId,
				targetUserId: seeded.memberId,
			});

		await t.run(async (ctx) => {
			const membership = await ctx.db
				.query("householdMembers")
				.withIndex("by_householdId_and_userId", (q) =>
					q.eq("householdId", seeded.householdId).eq("userId", seeded.memberId),
				)
				.unique();
			expect(membership).toBeNull();
		});
	});

	test("addMember snapshots explicit profile fields and is idempotent", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_420_000_000;

		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Alex Owner",
				tokenIdentifier: "test|owner-add-member",
				createdAt: now,
				updatedAt: now,
			});
			const memberId = await ctx.db.insert("users", {
				name: "Fallback Name",
				email: "fallback@example.com",
				tokenIdentifier: "test|member-add-member",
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

			return { householdId, memberId };
		});

		await t.mutation(internal.household_members.addMember, {
			householdId: seeded.householdId,
			userId: seeded.memberId,
			userEmail: "explicit@example.com",
			userName: "Explicit Name",
			role: "member",
		});
		await t.mutation(internal.household_members.addMember, {
			householdId: seeded.householdId,
			userId: seeded.memberId,
			role: "owner",
		});

		await t.run(async (ctx) => {
			const memberships = await ctx.db
				.query("householdMembers")
				.withIndex("by_householdId_and_userId", (q) =>
					q.eq("householdId", seeded.householdId).eq("userId", seeded.memberId),
				)
				.collect();
			expect(memberships).toHaveLength(1);
			expect(memberships[0]).toMatchObject({
				role: "member",
				userEmail: "explicit@example.com",
				userName: "Explicit Name",
			});
		});
	});
});
