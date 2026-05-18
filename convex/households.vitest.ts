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

describe("households", () => {
	test("returns the signed-in user's current household and enforces membership on direct reads", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_290_000_000;
		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Owner",
				tokenIdentifier: "test|owner-current-household",
				createdAt: now,
				updatedAt: now,
			});
			const outsiderId = await ctx.db.insert("users", {
				name: "Outsider",
				tokenIdentifier: "test|outsider-current-household",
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
			return { ownerId, outsiderId, householdId };
		});

		expect(await t.query(api.households.getCurrentHousehold, {})).toBeNull();
		await expect(
			t
				.withIdentity(asUserIdentity(seeded.ownerId))
				.query(api.households.getCurrentHousehold, {}),
		).resolves.toMatchObject({
			_id: seeded.householdId,
			name: "Home",
		});
		await expect(
			t
				.withIdentity(asUserIdentity(seeded.ownerId))
				.query(api.households.getHousehold, {
					householdId: seeded.householdId,
				}),
		).resolves.toMatchObject({
			_id: seeded.householdId,
			name: "Home",
		});
		await expect(
			t
				.withIdentity(asUserIdentity(seeded.outsiderId))
				.query(api.households.getHousehold, {
					householdId: seeded.householdId,
				}),
		).rejects.toThrow("Not a member of this household");
	});

	test("creates a household with a timezone and household-owned source", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const userId = await t.run(async (ctx) =>
			ctx.db.insert("users", {
				name: "Creator",
				email: "creator@example.com",
				tokenIdentifier: "test|creator",
				createdAt: now,
				updatedAt: now,
			}),
		);

		const householdId = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.households.createHousehold, {
				name: "Oak House",
				displayName: "Creator Person",
				timezone: "Asia/Singapore",
				dateFormatPreference: "month_day",
			});

		await t.run(async (ctx) => {
			const household = await ctx.db.get(householdId);
			expect(household?.timezone).toBe("Asia/Singapore");
			expect(household?.dateFormatPreference).toBe("month_day");

			const [source] = await ctx.db
				.query("sources")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(1);
			expect(source?.householdId).toBe(householdId);
			expect(source?.kind).toBe("forwardingEmail");
			expect("createdBy" in (source ?? {})).toBe(false);
		});
	});

	test("trims household names and falls back to UTC for blank timezones", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_305_000_000;
		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Owner",
				tokenIdentifier: "test|owner-household-normalization",
				createdAt: now,
				updatedAt: now,
			});
			const householdId = await ctx.db.insert("households", {
				name: "Home",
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
			return { ownerId, householdId };
		});

		const authed = t.withIdentity(asUserIdentity(seeded.ownerId));
		await authed.mutation(api.households.updateName, {
			householdId: seeded.householdId,
			name: "  New Home  ",
		});
		await authed.mutation(api.households.updateTimezone, {
			householdId: seeded.householdId,
			timezone: "   ",
		});
		await authed.mutation(api.households.updateDateFormatPreference, {
			householdId: seeded.householdId,
			dateFormatPreference: "unsupported",
		});

		await t.run(async (ctx) => {
			const household = await ctx.db.get(seeded.householdId);
			expect(household).toMatchObject({
				name: "New Home",
				timezone: "UTC",
				dateFormatPreference: "day_month",
			});
		});
	});

	test("only household owners can update timezone", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Owner",
				tokenIdentifier: "test|owner",
				createdAt: now,
				updatedAt: now,
			});
			const memberId = await ctx.db.insert("users", {
				name: "Member",
				tokenIdentifier: "test|member",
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

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.memberId))
				.mutation(api.households.updateTimezone, {
					householdId: seeded.householdId,
					timezone: "America/Los_Angeles",
				}),
		).rejects.toThrow("Owner access required");

		await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.mutation(api.households.updateTimezone, {
				householdId: seeded.householdId,
				timezone: "America/Los_Angeles",
			});

		await t.run(async (ctx) => {
			const household = await ctx.db.get(seeded.householdId);
			expect(household?.timezone).toBe("America/Los_Angeles");
		});
	});

	test("defaults and updates household date format preference", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const seeded = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Owner",
				tokenIdentifier: "test|owner-date-format",
				createdAt: now,
				updatedAt: now,
			});
			const memberId = await ctx.db.insert("users", {
				name: "Member",
				tokenIdentifier: "test|member-date-format",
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

		await expect(
			t
				.withIdentity(asUserIdentity(seeded.memberId))
				.mutation(api.households.updateDateFormatPreference, {
					householdId: seeded.householdId,
					dateFormatPreference: "month_day",
				}),
		).rejects.toThrow("Owner access required");

		await t
			.withIdentity(asUserIdentity(seeded.ownerId))
			.mutation(api.households.updateDateFormatPreference, {
				householdId: seeded.householdId,
				dateFormatPreference: "month_day",
			});

		await t.run(async (ctx) => {
			const household = await ctx.db.get(seeded.householdId);
			expect(household?.dateFormatPreference).toBe("month_day");
		});
	});

	test("backfills existing households to day-month date format", async () => {
		const t = convexTest(schema, modules);
		registerMigrationsComponent(t);
		const now = 1_712_300_000_000;
		const householdId = await t.run(async (ctx) => {
			const ownerId = await ctx.db.insert("users", {
				name: "Owner",
				tokenIdentifier: "test|owner-backfill-date-format",
				createdAt: now,
				updatedAt: now,
			});
			return await ctx.db.insert("households", {
				name: "Home",
				timezone: "UTC",
				createdBy: ownerId,
				createdAt: now,
				updatedAt: now,
			});
		});

		await t.mutation(
			internal.migrations.runBackfillHouseholdDateFormatPreference,
			{
				batchSize: 10,
			},
		);

		await t.run(async (ctx) => {
			const household = await ctx.db.get(householdId);
			expect(household?.dateFormatPreference).toBe("day_month");
		});
	});
});
