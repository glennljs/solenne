import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import { ensureForwardingSourceForHousehold } from "./forwarding";
import {
	requireHouseholdMemberForQuery,
	requireHouseholdOwner,
	requireUser,
} from "./lib/helpers";
import { syncHouseholdMemberProfilesForUser } from "./lib/householdMemberProfiles";

type DateFormatPreference = "month_day" | "day_month";

function normalizeTimezone(timezone: string) {
	return timezone.trim() || "UTC";
}

const DATE_FORMAT_PREFERENCES = new Set<DateFormatPreference>([
	"month_day",
	"day_month",
]);

function normalizeDateFormatPreference(
	value: string | undefined,
): DateFormatPreference {
	return value && DATE_FORMAT_PREFERENCES.has(value as DateFormatPreference)
		? (value as DateFormatPreference)
		: "day_month";
}

export const createHousehold = mutation({
	args: {
		name: v.string(),
		timezone: v.string(),
		dateFormatPreference: v.optional(v.string()),
		displayName: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const displayName = args.displayName?.trim();
		let user = await ctx.db.get(userId);
		if (args.displayName) {
			await ctx.db.patch(userId, { name: displayName });
			if (user) {
				user = {
					...user,
					name: displayName,
				};
				await syncHouseholdMemberProfilesForUser(ctx, userId, user);
			} else {
				await syncHouseholdMemberProfilesForUser(ctx, userId);
				user = await ctx.db.get(userId);
			}
		}
		const now = Date.now();
		const householdId = await ctx.db.insert("households", {
			name: args.name,
			createdBy: userId,
			timezone: normalizeTimezone(args.timezone),
			dateFormatPreference: normalizeDateFormatPreference(
				args.dateFormatPreference,
			),
			createdAt: now,
			updatedAt: now,
		});
		await ctx.runMutation(internal.household_members.addMember, {
			householdId,
			userId,
			userEmail: user?.email,
			userName: displayName ?? user?.name,
			role: "owner",
		});

		const { forwardingAddress } = await ensureForwardingSourceForHousehold(
			ctx,
			{
				householdId,
				householdName: args.name.trim() || args.name,
			},
		);
		const creator = await ctx.db.get(userId);
		if (creator?.mobileOnboardingCohort === "v2") {
			await ctx.scheduler.runAfter(
				24 * 60 * 60 * 1000,
				internal.notifications.sendOnboardingRecoveryEmail,
				{ householdId, userId },
			);
		}
		await ctx.runMutation(internal.notifications.enqueue, {
			type: "welcome",
			idempotencyKey: `welcome:${householdId}:${userId}`,
			householdId,
			userId,
			metadata: {
				firstName: displayName ?? user?.name,
				householdName: args.name.trim() || args.name,
				forwardingAddress,
			},
		});
		await ctx.runMutation(internal.notifications.flushEmailQueue, { limit: 5 });
		return householdId;
	},
});

export const getCurrentHousehold = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return null;
		const memberships = await ctx.db
			.query("householdMembers")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.take(1);
		if (memberships.length === 0) return null;
		return await ctx.db.get(memberships[0].householdId);
	},
});

export const getHousehold = query({
	args: { householdId: v.id("households") },
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return null;
		return await ctx.db.get(args.householdId);
	},
});

export const updateName = mutation({
	args: { householdId: v.id("households"), name: v.string() },
	handler: async (ctx, args) => {
		await requireHouseholdOwner(ctx, args.householdId);
		await ctx.db.patch(args.householdId, {
			name: args.name.trim(),
			updatedAt: Date.now(),
		});
	},
});

export const updateTimezone = mutation({
	args: { householdId: v.id("households"), timezone: v.string() },
	handler: async (ctx, args) => {
		await requireHouseholdOwner(ctx, args.householdId);
		await ctx.db.patch(args.householdId, {
			timezone: normalizeTimezone(args.timezone),
			updatedAt: Date.now(),
		});
	},
});

export const updateDateFormatPreference = mutation({
	args: { householdId: v.id("households"), dateFormatPreference: v.string() },
	handler: async (ctx, args) => {
		await requireHouseholdOwner(ctx, args.householdId);
		await ctx.db.patch(args.householdId, {
			dateFormatPreference: normalizeDateFormatPreference(
				args.dateFormatPreference,
			),
			updatedAt: Date.now(),
		});
	},
});
