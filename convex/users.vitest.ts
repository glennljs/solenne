import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

async function seedUserHousehold() {
	const t = convexTest(schema, modules);
	const now = 1_712_600_000_000;
	const seeded = await t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Alex Parent",
			email: "alex@example.com",
			tokenIdentifier: "test|users-alex",
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Oak House",
			timezone: "Asia/Singapore",
			createdBy: userId,
			createdAt: now,
			updatedAt: now,
		});
		const membershipId = await ctx.db.insert("householdMembers", {
			householdId,
			userId,
			userName: "Alex Parent",
			userEmail: "alex@example.com",
			role: "owner",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});

		return { userId, householdId, membershipId };
	});
	return { t, seeded };
}

describe("users", () => {
	test("getCurrentUser returns null when signed out and the user when authenticated", async () => {
		const { t, seeded } = await seedUserHousehold();

		expect(await t.query(api.users.getCurrentUser, {})).toBeNull();
		await expect(
			t
				.withIdentity(asUserIdentity(seeded.userId))
				.query(api.users.getCurrentUser, {}),
		).resolves.toMatchObject({
			_id: seeded.userId,
			email: "alex@example.com",
		});
	});

	test("product tour mutations set and clear the persisted completion flags", async () => {
		const { t, seeded } = await seedUserHousehold();
		const authed = t.withIdentity(asUserIdentity(seeded.userId));

		await authed.mutation(api.users.completeProductTour, {});
		await authed.mutation(api.users.skipProductTour, {});
		await t.run(async (ctx) => {
			const user = await ctx.db.get(seeded.userId);
			expect(user?.productTourCompletedAt).toBeTypeOf("number");
			expect(user?.productTourSkippedAt).toBeTypeOf("number");
		});

		await authed.mutation(api.users.resetProductTour, {});
		await t.run(async (ctx) => {
			const user = await ctx.db.get(seeded.userId);
			expect(user?.productTourCompletedAt).toBeUndefined();
			expect(user?.productTourSkippedAt).toBeUndefined();
		});
	});

	test("mobile onboarding flags can be set, cleared, and reset together", async () => {
		const { t, seeded } = await seedUserHousehold();
		const authed = t.withIdentity(asUserIdentity(seeded.userId));

		await authed.mutation(api.users.markMobileIntroSeen, {});
		await authed.mutation(api.users.dismissActivationChecklist, {});
		await expect(
			authed.mutation(api.users.markMobileTipSeen, { tip: "approve" }),
		).resolves.toBe(true);
		await expect(
			authed.mutation(api.users.markMobileTipSeen, { tip: "approve" }),
		).resolves.toBe(false);
		await expect(
			authed.mutation(api.users.markFirstCandidateBannerSeen, {}),
		).resolves.toBe(true);
		await expect(
			authed.mutation(api.users.markFirstCandidateBannerSeen, {}),
		).resolves.toBe(false);

		await authed.mutation(api.users.setMobileOnboardingFlag, {
			flag: "tipCalendar",
			seen: true,
		});
		await authed.mutation(api.users.setMobileOnboardingFlag, {
			flag: "tipCalendar",
			seen: false,
		});

		await t.run(async (ctx) => {
			const user = await ctx.db.get(seeded.userId);
			expect(user?.mobileIntroSeenAt).toBeTypeOf("number");
			expect(user?.activationChecklistDismissedAt).toBeTypeOf("number");
			expect(user?.mobileTipApproveSeenAt).toBeTypeOf("number");
			expect(user?.mobileTipCalendarSeenAt).toBeUndefined();
			expect(user?.firstCandidateBannerSeenAt).toBeTypeOf("number");
		});

		await authed.mutation(api.users.resetMobileOnboarding, {});
		await t.run(async (ctx) => {
			const user = await ctx.db.get(seeded.userId);
			expect(user?.mobileIntroSeenAt).toBeUndefined();
			expect(user?.activationChecklistDismissedAt).toBeUndefined();
			expect(user?.mobileTipApproveSeenAt).toBeUndefined();
			expect(user?.mobileTipCalendarSeenAt).toBeUndefined();
			expect(user?.firstCandidateBannerSeenAt).toBeUndefined();
		});
	});

	test("updateProfile trims names and syncs denormalized household member profiles", async () => {
		const { t, seeded } = await seedUserHousehold();

		await t
			.withIdentity(asUserIdentity(seeded.userId))
			.mutation(api.users.updateProfile, {
				name: "  Alex Updated  ",
			});

		await t.run(async (ctx) => {
			const user = await ctx.db.get(seeded.userId);
			const membership = await ctx.db.get(seeded.membershipId);
			expect(user?.name).toBe("Alex Updated");
			expect(membership?.userName).toBe("Alex Updated");
		});
	});
});
