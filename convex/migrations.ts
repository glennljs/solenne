import { Migrations } from "@convex-dev/migrations";
import { components, internal } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { getPrimaryDateAt } from "./lib/itemDates";
import { getVisiblePrimaryDateAt } from "./lib/itemVisibility";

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

export const run = migrations.runner();

export const runBackfillItemPrimaryDateAt = migrations.runner(
	internal.migrations.backfillItemPrimaryDateAt,
);
