import { DAY_MS, UPCOMING_WINDOW_DAYS } from "@solenne/constants";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { normalizeActionability } from "./actionability";
import { getEndOfLocalDay, getStartOfLocalDay } from "./localDay";

export type BadgeCounts = {
	count: number;
	candidateCount: number;
	overdueCount: number;
	needsActionCount: number;
};

export const dueBoundary = (item: Doc<"items">, timezone: string) => {
	if (item.dueAt === undefined) return undefined;
	return item.allDay ? getEndOfLocalDay(item.dueAt, timezone) : item.dueAt;
};

const shouldCountActionItem = (
	item: Doc<"items">,
	now: number,
	timezone: string,
	needsActionDueEnd: number,
) => {
	if (normalizeActionability(item.actionability) !== "action") return null;
	const due = dueBoundary(item, timezone);
	if (due !== undefined) {
		if (due < now) return "overdue" as const;
		if (due <= needsActionDueEnd) return "needsAction" as const;
		return null;
	}
	if (item.startAt !== undefined) return null;
	return "needsAction" as const;
};

const countPendingCandidates = async (
	ctx: QueryCtx,
	householdId: Id<"households">,
) => {
	const candidates = await ctx.db
		.query("extractionCandidates")
		.withIndex("by_householdId_and_status", (q) =>
			q.eq("householdId", householdId).eq("status", "pendingReview"),
		)
		.collect();
	return candidates.length;
};

const listOpenItems = async (ctx: QueryCtx, householdId: Id<"households">) => {
	const statuses = ["new", "active"] as const;
	const itemGroups = await Promise.all(
		statuses.map((status) =>
			ctx.db
				.query("items")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId).eq("status", status),
				)
				.collect(),
		),
	);
	return itemGroups.flat();
};

export const computeActionableBadgeCounts = async (
	ctx: QueryCtx,
	householdId: Id<"households">,
	timezone: string,
	now: number,
): Promise<BadgeCounts> => {
	const todayStart = getStartOfLocalDay(now, timezone);
	const needsActionDueEnd =
		todayStart + (UPCOMING_WINDOW_DAYS + 1) * DAY_MS - 1;
	const candidateCount = await countPendingCandidates(ctx, householdId);
	const items = await listOpenItems(ctx, householdId);
	let overdueCount = 0;
	let needsActionCount = 0;

	for (const item of items) {
		const bucket = shouldCountActionItem(
			item,
			now,
			timezone,
			needsActionDueEnd,
		);
		if (bucket === "overdue") overdueCount += 1;
		if (bucket === "needsAction") needsActionCount += 1;
	}

	return {
		count: candidateCount + overdueCount + needsActionCount,
		candidateCount,
		overdueCount,
		needsActionCount,
	};
};
