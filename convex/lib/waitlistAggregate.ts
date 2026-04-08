import { TableAggregate } from "@convex-dev/aggregate";
import { components } from "../_generated/api";
import type { DataModel } from "../_generated/dataModel";

export const waitlistAggregate = new TableAggregate<{
	Key: null;
	DataModel: DataModel;
	TableName: "waitlist";
}>(components.waitlistAggregate, {
	sortKey: () => null,
});
