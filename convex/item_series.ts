import {
	addDaysToLocalDate,
	describeRecurrence,
	epochToLocalDate,
	RECURRENCE_HORIZON_DAYS,
} from "@solenne/recurrence";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalMutation, mutation, query } from "./_generated/server";
import { applyDismiss, applyUpdateItem } from "./items";
import { editableItemFields } from "./lib/assistant_shared";
import {
	requireHouseholdMember,
	requireHouseholdMemberForQuery,
	requireUser,
} from "./lib/helpers";
import {
	applyCreateSeries,
	getSeriesRule,
	materializeSeriesSlice,
	recurrenceArgValidator,
} from "./lib/item_series_apply";

/** Series scanned per daily top-up run; the next run catches any overflow. */
const TOPUP_SCAN_LIMIT = 200;

function getSeriesHorizonDate(series: Doc<"itemSeries">): string {
	const today = epochToLocalDate(Date.now(), series.timezone);
	const horizon = addDaysToLocalDate(today, RECURRENCE_HORIZON_DAYS);
	return series.untilDate && series.untilDate < horizon
		? series.untilDate
		: horizon;
}

/**
 * Fill `seriesId`'s occurrence docs out to the rolling horizon, batching via
 * self-rescheduling when a single transaction would insert too many docs.
 */
export const materializeSeries = internalMutation({
	args: { seriesId: v.id("itemSeries") },
	handler: async (ctx, args) => {
		const series = await ctx.db.get(args.seriesId);
		if (!series || series.status !== "active") return null;

		const result = await materializeSeriesSlice(ctx, series, {
			toDate: getSeriesHorizonDate(series),
		});
		if (!result.done) {
			await ctx.scheduler.runAfter(0, internal.item_series.materializeSeries, {
				seriesId: args.seriesId,
			});
		}
		return null;
	},
});

/**
 * Daily cron: top up every active series whose materialization cursor lags
 * the rolling horizon. Idempotent — slots with existing docs are skipped.
 */
export const topUpAllSeries = internalMutation({
	args: {},
	handler: async (ctx) => {
		// Coarse UTC-based horizon for the index scan; each series recomputes
		// its exact horizon in its own timezone (off by at most a day, which
		// the next daily run absorbs).
		const scanHorizon = addDaysToLocalDate(
			epochToLocalDate(Date.now(), "UTC"),
			RECURRENCE_HORIZON_DAYS + 1,
		);
		const stale = await ctx.db
			.query("itemSeries")
			.withIndex("by_status_and_materializedUntilDate", (q) =>
				q.eq("status", "active").lt("materializedUntilDate", scanHorizon),
			)
			.take(TOPUP_SCAN_LIMIT);
		for (const series of stale) {
			await ctx.scheduler.runAfter(0, internal.item_series.materializeSeries, {
				seriesId: series._id,
			});
		}
		return null;
	},
});

/** Recurrence details for an item's editor, or null when not in a series. */
export const getForItem = query({
	args: { itemId: v.id("items") },
	handler: async (ctx, args) => {
		const item = await ctx.db.get(args.itemId);
		if (!item?.seriesId) return null;
		if (!(await requireHouseholdMemberForQuery(ctx, item.householdId)))
			return null;
		const series = await ctx.db.get(item.seriesId);
		if (!series) return null;
		return {
			seriesId: series._id,
			status: series.status,
			frequency: series.frequency,
			interval: series.interval,
			byWeekdays: series.byWeekdays ?? null,
			anchorDate: series.anchorDate,
			untilDate: series.untilDate ?? null,
			count: series.count ?? null,
			timezone: series.timezone,
			occurrenceDate: item.occurrenceDate ?? null,
			label: describeRecurrence(getSeriesRule(series)),
		};
	},
});

async function loadSeriesOccurrence(ctx: MutationCtx, itemId: Id<"items">) {
	const item = await ctx.db.get(itemId);
	if (!item) throw new ConvexError("Item not found");
	if (!item.seriesId || !item.occurrenceDate) {
		throw new ConvexError("Item is not part of a repeating series");
	}
	const series = await ctx.db.get(item.seriesId);
	if (!series) throw new ConvexError("Series not found");
	await requireHouseholdMember(ctx, item.householdId);
	const { userId } = await requireUser(ctx);
	return { item, series, userId };
}

/**
 * Truncate `series` so it ends before `occurrenceDate`, and hard-delete the
 * machine-generated future occurrences that nobody has touched (status
 * "new"), along with their audit rows. Touched occurrences (done, active,
 * dismissed) stay as history; their slots belong to the ended series.
 */
async function truncateSeriesAtOccurrence(
	ctx: MutationCtx,
	series: Doc<"itemSeries">,
	occurrenceDate: string,
	keepItemId: Id<"items">,
) {
	const hasEarlierOccurrences = occurrenceDate > series.anchorDate;
	await ctx.db.patch(series._id, {
		status: hasEarlierOccurrences ? "ended" : "deleted",
		untilDate: hasEarlierOccurrences
			? addDaysToLocalDate(occurrenceDate, -1)
			: series.anchorDate,
		updatedAt: Date.now(),
	});

	// Bounded by the materialization horizon (~90 docs max per series).
	const futureOccurrences = await ctx.db
		.query("items")
		.withIndex("by_seriesId_and_occurrenceDate", (q) =>
			q.eq("seriesId", series._id).gte("occurrenceDate", occurrenceDate),
		)
		.collect();
	for (const occurrence of futureOccurrences) {
		if (occurrence._id === keepItemId) continue;
		if (occurrence.status !== "new") continue;
		const events = await ctx.db
			.query("itemEvents")
			.withIndex("by_itemId", (q) => q.eq("itemId", occurrence._id))
			.collect();
		for (const event of events) {
			await ctx.db.delete(event._id);
		}
		await ctx.db.delete(occurrence._id);
	}
}

/**
 * "This and all future occurrences" edit: truncate the old series before the
 * edited occurrence, apply the field edits to the edited occurrence, and —
 * unless recurrence is null ("stop repeating") — start a new series anchored
 * at the edited occurrence with the edited fields as its template.
 */
export const updateThisAndFuture = mutation({
	args: {
		itemId: v.id("items"),
		...editableItemFields,
		recurrence: v.union(recurrenceArgValidator, v.null()),
	},
	handler: async (ctx, args) => {
		const { itemId, recurrence, ...fields } = args;
		const { item, series, userId } = await loadSeriesOccurrence(ctx, itemId);
		const occurrenceDate = item.occurrenceDate as string;

		await truncateSeriesAtOccurrence(ctx, series, occurrenceDate, itemId);

		await applyUpdateItem(ctx, {
			item,
			itemId,
			actorUserId: userId,
			fields,
			eventData: { seriesId: series._id, seriesAction: "splitFuture" },
		});

		if (recurrence === null) {
			// Stop repeating: the edited occurrence becomes a standalone item.
			await ctx.db.patch(itemId, {
				seriesId: undefined,
				occurrenceDate: undefined,
				updatedAt: Date.now(),
			});
			return { itemId, seriesId: null };
		}

		const created = await applyCreateSeries(ctx, {
			householdId: item.householdId,
			actorUserId: userId,
			fields,
			recurrence,
			allowUnassigned: true,
			origin: item.origin,
			createdVia: item.createdVia,
			eventSummary: "Split repeating series",
			adoptItemId: itemId,
		});
		return { itemId, seriesId: created.seriesId };
	},
});

/**
 * "This and all future occurrences" delete: truncate the series and dismiss
 * the target occurrence (dismissal keeps the doc, so the client's undo toast
 * and history behavior still work for the item the user is looking at).
 */
export const deleteThisAndFuture = mutation({
	args: { itemId: v.id("items") },
	handler: async (ctx, args) => {
		const { item, series, userId } = await loadSeriesOccurrence(
			ctx,
			args.itemId,
		);
		const occurrenceDate = item.occurrenceDate as string;

		await truncateSeriesAtOccurrence(ctx, series, occurrenceDate, args.itemId);

		if (item.status !== "dismissed") {
			await applyDismiss(ctx, {
				item,
				itemId: args.itemId,
				actorUserId: userId,
			});
		}
		return { itemId: args.itemId };
	},
});
