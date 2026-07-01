import { Migrations } from "@convex-dev/migrations";
import { components, internal } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { getHouseholdMemberProfileSnapshot } from "./lib/householdMemberProfiles";
import { getPrimaryDateAt } from "./lib/itemDates";
import { getVisiblePrimaryDateAt } from "./lib/itemVisibility";
import { waitlistAggregate } from "./lib/waitlistAggregate";

export const migrations = new Migrations<DataModel>(components.migrations);

function getUsagePeriod(timestamp: number): string {
	const date = new Date(timestamp);
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, "0");
	return `${year}-${month}`;
}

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

export const backfillHouseholdAiUsageCap = migrations.define({
	table: "households",
	migrateOne: async (_ctx, household) => {
		if (household.aiUsageCap !== undefined) {
			return;
		}
		return {
			aiUsageCap: household.emailProcessingCap ?? ("unlimited" as const),
		};
	},
});

export const backfillItemCreatedVia = migrations.define({
	table: "items",
	migrateOne: async (_ctx, item) => {
		if (item.createdVia !== undefined) {
			return;
		}
		if (item.origin === "manual") {
			return { createdVia: "manual" as const };
		}
		if (item.messageId !== undefined) {
			return { createdVia: "emailExtraction" as const };
		}
	},
});

export const backfillHouseholdAiUsageFromEmailUsage = migrations.define({
	table: "householdEmailUsage",
	migrateOne: async (ctx, usage) => {
		const existing = await ctx.db
			.query("householdAiUsage")
			.withIndex("by_householdId_and_period", (q) =>
				q.eq("householdId", usage.householdId).eq("period", usage.period),
			)
			.unique();
		if (!existing) {
			await ctx.db.insert("householdAiUsage", {
				householdId: usage.householdId,
				period: usage.period,
				completedUnits: usage.completedCount,
				reservedUnits: usage.reservedCount,
				emailExtractionCompletedUnits: usage.completedCount,
				emailExtractionReservedUnits: usage.reservedCount,
				aiRequestCompletedUnits: 0,
				aiRequestReservedUnits: 0,
				createdAt: usage.createdAt,
				updatedAt: usage.updatedAt,
			});
			return;
		}
		const completedUnits = Math.max(
			existing.completedUnits,
			usage.completedCount,
		);
		const reservedUnits = Math.max(existing.reservedUnits, usage.reservedCount);
		if (
			completedUnits === existing.completedUnits &&
			reservedUnits === existing.reservedUnits
		) {
			return;
		}
		await ctx.db.patch(existing._id, {
			completedUnits,
			reservedUnits,
			updatedAt: Math.max(existing.updatedAt, usage.updatedAt),
		});
	},
});

export const backfillEmailAiUsageReservations = migrations.define({
	table: "messages",
	migrateOne: async (ctx, message) => {
		if (
			message.usageCountedAt === undefined &&
			message.usageReservedAt === undefined
		) {
			return;
		}

		const opKey = `email:${message._id}`;
		const existing = await ctx.db
			.query("aiUsageReservations")
			.withIndex("by_opKey", (q) => q.eq("opKey", opKey))
			.unique();
		if (existing) {
			return;
		}

		const status =
			message.usageCountedAt !== undefined
				? ("counted" as const)
				: ("reserved" as const);
		const statusTimestamp =
			message.usageCountedAt ?? message.usageReservedAt ?? Date.now();
		const period = message.usagePeriod ?? getUsagePeriod(statusTimestamp);
		await ctx.db.insert("aiUsageReservations", {
			opKey,
			householdId: message.householdId,
			period,
			kind: "emailExtraction",
			units: 1,
			status,
			reservedAt: message.usageReservedAt ?? statusTimestamp,
			countedAt: message.usageCountedAt,
			releasedAt: undefined,
		});
	},
});

export const backfillHouseholdAiUsageBuckets = migrations.define({
	table: "householdAiUsage",
	migrateOne: async (ctx, usage) => {
		let emailExtractionCompletedUnits = 0;
		let emailExtractionReservedUnits = 0;
		let aiRequestCompletedUnits = 0;
		let aiRequestReservedUnits = 0;

		for await (const message of ctx.db
			.query("messages")
			.withIndex("by_householdId", (q) =>
				q.eq("householdId", usage.householdId),
			)) {
			const statusTimestamp = message.usageCountedAt ?? message.usageReservedAt;
			if (statusTimestamp === undefined) continue;
			const period = message.usagePeriod ?? getUsagePeriod(statusTimestamp);
			if (period !== usage.period) continue;

			if (message.usageCountedAt !== undefined) {
				emailExtractionCompletedUnits += 1;
			} else {
				emailExtractionReservedUnits += 1;
			}
		}

		for await (const reservation of ctx.db
			.query("aiUsageReservations")
			.withIndex("by_householdId_and_period", (q) =>
				q.eq("householdId", usage.householdId).eq("period", usage.period),
			)) {
			if (reservation.kind === "emailExtraction") continue;
			if (reservation.status === "counted") {
				aiRequestCompletedUnits += reservation.units;
			} else if (reservation.status === "reserved") {
				aiRequestReservedUnits += reservation.units;
			}
		}

		if (
			emailExtractionCompletedUnits === 0 &&
			emailExtractionReservedUnits === 0
		) {
			const legacyEmailUsage = await ctx.db
				.query("householdEmailUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", usage.householdId).eq("period", usage.period),
				)
				.unique();
			emailExtractionCompletedUnits =
				legacyEmailUsage?.completedCount ?? emailExtractionCompletedUnits;
			emailExtractionReservedUnits =
				legacyEmailUsage?.reservedCount ?? emailExtractionReservedUnits;
		}

		if (
			usage.emailExtractionCompletedUnits === emailExtractionCompletedUnits &&
			usage.emailExtractionReservedUnits === emailExtractionReservedUnits &&
			usage.aiRequestCompletedUnits === aiRequestCompletedUnits &&
			usage.aiRequestReservedUnits === aiRequestReservedUnits
		) {
			return;
		}

		return {
			emailExtractionCompletedUnits,
			emailExtractionReservedUnits,
			aiRequestCompletedUnits,
			aiRequestReservedUnits,
		};
	},
});

// Ran on dev 2026-07-02. Still needed once in prod (existing prod rows carry
// changeSummaryEnabled from when it was required); delete this and the
// schema field after that run.
export const clearDeprecatedNotificationPrefFields = migrations.define({
	table: "notificationPrefs",
	migrateOne: async (_ctx, prefs) => {
		if (prefs.changeSummaryEnabled === undefined) {
			return;
		}
		return { changeSummaryEnabled: undefined };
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

export const runBackfillHouseholdAiUsageCap = migrations.runner(
	internal.migrations.backfillHouseholdAiUsageCap,
);

export const runBackfillItemCreatedVia = migrations.runner(
	internal.migrations.backfillItemCreatedVia,
);

export const runBackfillHouseholdAiUsageFromEmailUsage = migrations.runner(
	internal.migrations.backfillHouseholdAiUsageFromEmailUsage,
);

export const runBackfillEmailAiUsageReservations = migrations.runner(
	internal.migrations.backfillEmailAiUsageReservations,
);

export const runBackfillHouseholdAiUsageBuckets = migrations.runner(
	internal.migrations.backfillHouseholdAiUsageBuckets,
);

export const runClearDeprecatedNotificationPrefFields = migrations.runner(
	internal.migrations.clearDeprecatedNotificationPrefFields,
);
