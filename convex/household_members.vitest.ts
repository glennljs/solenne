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
});
