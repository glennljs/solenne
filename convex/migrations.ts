import { Migrations } from "@convex-dev/migrations";
import { components, internal } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { getHouseholdMemberProfileSnapshot } from "./lib/householdMemberProfiles";
import { getPrimaryDateAt } from "./lib/itemDates";
import { getVisiblePrimaryDateAt } from "./lib/itemVisibility";
import { waitlistAggregate } from "./lib/waitlistAggregate";

export const migrations = new Migrations<DataModel>(components.migrations);

export const backfillItemPrimaryDateAt = migrations.define({
	table: "items",
	migrateOne: async (_ctx, item) => {
		const primaryDateAt = getPrimaryDateAt(item);
		const visiblePrimaryDateAt = getVisiblePrimaryDateAt({
			status: item.status,
			primaryDateAt,
			startAt: item.startAt,
			dueAt: item.dueAt,
		});
		if (
			item.primaryDateAt === primaryDateAt &&
			item.visiblePrimaryDateAt === visiblePrimaryDateAt
		) {
			return;
		}
		return { primaryDateAt, visiblePrimaryDateAt };
	},
});

export const backfillHouseholdMemberProfiles = migrations.define({
	table: "householdMembers",
	migrateOne: async (ctx, member) => {
		const user = await ctx.db.get(member.userId);
		if (!user) {
			return;
		}

		const snapshot = getHouseholdMemberProfileSnapshot(user);
		if (
			member.userName === snapshot.userName &&
			member.userEmail === snapshot.userEmail
		) {
			return;
		}

		return snapshot;
	},
});

export const backfillWaitlistAggregate = migrations.define({
	table: "waitlist",
	migrateOne: async (ctx, entry) => {
		await waitlistAggregate.insertIfDoesNotExist(ctx, entry);
	},
});

export const backfillHouseholdDateFormatPreference = migrations.define({
	table: "households",
	migrateOne: async (_ctx, household) => {
		if (household.dateFormatPreference === "day_month") {
			return;
		}
		return { dateFormatPreference: "day_month" as const };
	},
});

export const backfillWaitingItemsToActive = migrations.define({
	table: "items",
	migrateOne: async (ctx, item) => {
		if (item.status !== "waiting") {
			return;
		}

		const now = Date.now();
		await ctx.db.insert("itemEvents", {
			householdId: item.householdId,
			itemId: item._id,
			messageId: item.messageId,
			eventType: "statusChanged",
			summary: "Reopened from removed waiting state",
			createdAt: now,
		});

		return {
			status: "active" as const,
			visiblePrimaryDateAt: getVisiblePrimaryDateAt({
				status: "active",
				primaryDateAt: item.primaryDateAt,
				startAt: item.startAt,
				dueAt: item.dueAt,
			}),
			updatedAt: now,
		};
	},
});

export const run = migrations.runner();

export const runBackfillItemPrimaryDateAt = migrations.runner(
	internal.migrations.backfillItemPrimaryDateAt,
);

export const runBackfillHouseholdMemberProfiles = migrations.runner(
	internal.migrations.backfillHouseholdMemberProfiles,
);

export const runBackfillWaitlistAggregate = migrations.runner(
	internal.migrations.backfillWaitlistAggregate,
);

export const runBackfillHouseholdDateFormatPreference = migrations.runner(
	internal.migrations.backfillHouseholdDateFormatPreference,
);

export const runBackfillWaitingItemsToActive = migrations.runner(
	internal.migrations.backfillWaitingItemsToActive,
);
