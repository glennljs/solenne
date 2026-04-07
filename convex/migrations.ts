import { Migrations } from "@convex-dev/migrations";
import { components, internal } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { getPrimaryDateAt } from "./lib/itemDates";

export const migrations = new Migrations<DataModel>(components.migrations);

export const backfillItemPrimaryDateAt = migrations.define({
	table: "items",
	migrateOne: async (_ctx, item) => {
		const primaryDateAt = getPrimaryDateAt(item);
		if (item.primaryDateAt === primaryDateAt) {
			return;
		}
		return { primaryDateAt };
	},
});

export const run = migrations.runner();

export const runBackfillItemPrimaryDateAt = migrations.runner(
	internal.migrations.backfillItemPrimaryDateAt,
);
