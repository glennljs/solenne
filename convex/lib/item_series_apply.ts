import {
	addDaysToLocalDate,
	buildOccurrenceTiming,
	deriveSeriesTiming,
	expandOccurrenceDates,
	getRecurrenceRuleValidationError,
	type RecurrenceRule,
	type SeriesTiming,
} from "@solenne/recurrence";
import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { requireHouseholdPlanningWriteAccess } from "../billing";
import { validateEditablePlanningRecordTiming } from "./editable_planning_record";
import {
	type EditableItemArgs,
	normalizeEditableItemPatch,
	resolveCreateItemFields,
} from "./item_fields";
import { getVisiblePrimaryDateAt } from "./itemVisibility";
import { requireKidInHousehold } from "./kids";
import { getSafeTimezone } from "./localDay";

/** Max occurrence docs inserted per materialization run (transaction bound). */
export const MATERIALIZE_BATCH_LIMIT = 50;

export const recurrenceFrequencyValidator = v.union(
	v.literal("daily"),
	v.literal("weekly"),
	v.literal("monthly"),
	v.literal("yearly"),
);

/**
 * Client-facing recurrence rule. Anchor date and timing template are derived
 * server-side from the item's own dates and the household timezone, so
 * clients never send epoch-based recurrence data.
 */
export const recurrenceArgValidator = v.object({
	frequency: recurrenceFrequencyValidator,
	interval: v.number(),
	byWeekdays: v.optional(v.array(v.number())),
	untilDate: v.optional(v.string()),
	count: v.optional(v.number()),
});

export type RecurrenceArg = {
	frequency: "daily" | "weekly" | "monthly" | "yearly";
	interval: number;
	byWeekdays?: number[];
	untilDate?: string;
	count?: number;
};

export function getSeriesRule(series: Doc<"itemSeries">): RecurrenceRule {
	return {
		frequency: series.frequency,
		interval: series.interval,
		byWeekdays: series.byWeekdays,
		anchorDate: series.anchorDate,
		untilDate: series.untilDate,
		count: series.count,
	};
}

function getSeriesTiming(series: Doc<"itemSeries">): SeriesTiming {
	return {
		timingKind: series.timingKind,
		allDay: series.allDay,
		timeOfDayMinutes: series.timeOfDayMinutes,
		durationMinutes: series.durationMinutes,
		durationDays: series.durationDays,
	};
}

/**
 * Materialize occurrence item docs for `series` up to `toDate` (inclusive
 * local "YYYY-MM-DD"), at most `limit` inserts. Idempotent: a slot whose item
 * doc already exists — whatever its status — is never regenerated. Returns
 * whether the window is fully materialized.
 */
export async function materializeSeriesSlice(
	ctx: MutationCtx,
	series: Doc<"itemSeries">,
	options: {
		toDate: string;
		limit?: number;
		actorUserId?: Id<"users">;
		eventSummary?: string;
		eventData?: Record<string, string>;
	},
): Promise<{ done: boolean; firstItemId?: Id<"items"> }> {
	const limit = options.limit ?? MATERIALIZE_BATCH_LIMIT;
	const rule = getSeriesRule(series);
	const timing = getSeriesTiming(series);
	const dates = expandOccurrenceDates(rule, {
		afterDate: series.materializedUntilDate,
		toDate: options.toDate,
		alreadyGeneratedCount: series.generatedCount,
		limit,
	});

	let firstItemId: Id<"items"> | undefined;
	for (const occurrenceDate of dates) {
		const existing = await ctx.db
			.query("items")
			.withIndex("by_seriesId_and_occurrenceDate", (q) =>
				q.eq("seriesId", series._id).eq("occurrenceDate", occurrenceDate),
			)
			.first();
		if (existing) {
			firstItemId ??= existing._id;
			continue;
		}
		const occurrenceTiming = buildOccurrenceTiming(
			timing,
			occurrenceDate,
			series.timezone,
		);
		const primaryDateAt = occurrenceTiming.startAt ?? occurrenceTiming.dueAt;
		const now = Date.now();
		const itemId = await ctx.db.insert("items", {
			householdId: series.householdId,
			status: "new",
			actionability: series.template.actionability,
			type: series.template.type,
			origin: series.template.origin,
			createdVia: series.template.createdVia,
			ownerUserId: series.template.ownerUserId,
			kidId: series.template.kidId,
			changeState: "none",
			needsReview: false,
			title: series.template.title,
			summary: series.template.summary,
			location: series.template.location,
			dueAt: occurrenceTiming.dueAt,
			startAt: occurrenceTiming.startAt,
			endAt: occurrenceTiming.endAt,
			allDay: occurrenceTiming.allDay,
			primaryDateAt,
			visiblePrimaryDateAt: getVisiblePrimaryDateAt({
				status: "new",
				primaryDateAt,
				startAt: occurrenceTiming.startAt,
				dueAt: occurrenceTiming.dueAt,
			}),
			seriesId: series._id,
			occurrenceDate,
			createdAt: now,
			updatedAt: now,
		});
		await ctx.db.insert("itemEvents", {
			householdId: series.householdId,
			itemId,
			eventType: "created",
			summary: options.eventSummary ?? "Generated recurring occurrence",
			data: {
				...(options.eventData ?? {}),
				seriesId: series._id,
				occurrenceDate,
			},
			createdAt: now,
			...(options.actorUserId ? { actorUserId: options.actorUserId } : {}),
		});
		firstItemId ??= itemId;
	}

	const hitLimit = dates.length >= limit;
	const generatedCount = series.generatedCount + dates.length;
	const countExhausted =
		series.count !== undefined && generatedCount >= series.count;
	const untilExhausted =
		!hitLimit &&
		series.untilDate !== undefined &&
		series.untilDate <= options.toDate;
	const materializedUntilDate = hitLimit
		? dates[dates.length - 1]
		: options.toDate > series.materializedUntilDate
			? options.toDate
			: series.materializedUntilDate;

	await ctx.db.patch(series._id, {
		materializedUntilDate,
		generatedCount,
		...(series.status === "active" && (countExhausted || untilExhausted)
			? { status: "ended" as const }
			: {}),
		updatedAt: Date.now(),
	});

	return { done: !hitLimit || countExhausted, firstItemId };
}

/**
 * Create a recurring series plus its first occurrence (synchronously, so the
 * creating client sees an item immediately); the rest of the horizon is
 * materialized by a scheduled run of internal.item_series.materializeSeries.
 *
 * With `adoptItemId`, an existing item doc becomes the series' first
 * occurrence instead (used by this-and-future edits that split a series).
 */
export async function applyCreateSeries(
	ctx: MutationCtx,
	args: {
		householdId: Id<"households">;
		actorUserId: Id<"users">;
		fields: EditableItemArgs;
		recurrence: RecurrenceArg;
		allowUnassigned?: boolean;
		origin: Doc<"items">["origin"];
		createdVia?: Doc<"items">["createdVia"];
		eventSummary: string;
		eventData?: Record<string, string>;
		adoptItemId?: Id<"items">;
	},
) {
	await requireHouseholdPlanningWriteAccess(ctx, args.householdId);
	const fields = await resolveCreateItemFields(
		ctx,
		args.householdId,
		args.fields,
		args.allowUnassigned,
	);
	await requireKidInHousehold(ctx, args.householdId, fields.kidId);
	const patch = normalizeEditableItemPatch(fields);
	if (!patch.title) throw new ConvexError("Title is required");
	validateEditablePlanningRecordTiming(patch);

	const household = await ctx.db.get(args.householdId);
	const timezone = getSafeTimezone(household?.timezone);
	const derived = deriveSeriesTiming(patch, timezone);
	if (!derived) {
		throw new ConvexError("Repeating items need a start or due date");
	}

	const byWeekdays =
		args.recurrence.frequency === "weekly" && args.recurrence.byWeekdays
			? [...new Set(args.recurrence.byWeekdays)].sort((a, b) => a - b)
			: undefined;
	const ruleError = getRecurrenceRuleValidationError({
		...args.recurrence,
		byWeekdays,
		anchorDate: derived.anchorDate,
	});
	if (ruleError) throw new ConvexError(ruleError);

	// A weekly rule may exclude the item's own weekday ("repeat on Thursdays"
	// for a Tuesday-dated item). The series then starts on the first selected
	// weekday instead — the item's date only contributes the timing template.
	// Adopted items keep their own date as the anchor slot regardless.
	let anchorDate = derived.anchorDate;
	if (!args.adoptItemId && byWeekdays) {
		const [firstDate] = expandOccurrenceDates(
			{
				frequency: args.recurrence.frequency,
				interval: args.recurrence.interval,
				byWeekdays,
				anchorDate: derived.anchorDate,
				untilDate: args.recurrence.untilDate,
				count: args.recurrence.count,
			},
			{
				afterDate: addDaysToLocalDate(derived.anchorDate, -1),
				// The first selected weekday is at most interval weeks + 6 days out.
				toDate: addDaysToLocalDate(
					derived.anchorDate,
					args.recurrence.interval * 7 + 6,
				),
				alreadyGeneratedCount: 0,
				limit: 1,
			},
		);
		if (!firstDate) {
			throw new ConvexError(
				"This repeat rule has no occurrences before its end date",
			);
		}
		anchorDate = firstDate;
	}

	const now = Date.now();
	const seriesId = await ctx.db.insert("itemSeries", {
		householdId: args.householdId,
		createdByUserId: args.actorUserId,
		status: "active",
		frequency: args.recurrence.frequency,
		interval: args.recurrence.interval,
		byWeekdays,
		timezone,
		anchorDate,
		untilDate: args.recurrence.untilDate,
		count: args.recurrence.count,
		timingKind: derived.timing.timingKind,
		allDay: derived.timing.allDay,
		timeOfDayMinutes: derived.timing.timeOfDayMinutes,
		durationMinutes: derived.timing.durationMinutes,
		durationDays: derived.timing.durationDays,
		template: {
			actionability: patch.actionability,
			type: patch.type,
			title: patch.title,
			summary: patch.summary,
			location: patch.location,
			ownerUserId: patch.ownerUserId,
			kidId: "kidId" in patch ? patch.kidId : undefined,
			origin: args.origin,
			createdVia: args.createdVia,
		},
		// The day before the anchor: the anchor's own slot is generated next.
		materializedUntilDate: addDaysToLocalDate(anchorDate, -1),
		generatedCount: 0,
		createdAt: now,
		updatedAt: now,
	});

	let itemId: Id<"items">;
	if (args.adoptItemId) {
		// The adopted doc consumes the anchor slot; count it as generated.
		await ctx.db.patch(args.adoptItemId, {
			seriesId,
			occurrenceDate: anchorDate,
			updatedAt: now,
		});
		await ctx.db.patch(seriesId, {
			materializedUntilDate: anchorDate,
			generatedCount: 1,
		});
		itemId = args.adoptItemId;
	} else {
		const series = await ctx.db.get(seriesId);
		if (!series) throw new ConvexError("Series not found");
		const first = await materializeSeriesSlice(ctx, series, {
			toDate: anchorDate,
			limit: 1,
			actorUserId: args.actorUserId,
			eventSummary: args.eventSummary,
			eventData: args.eventData,
		});
		if (!first.firstItemId) {
			throw new ConvexError("Failed to create the first occurrence");
		}
		itemId = first.firstItemId;
	}

	await ctx.scheduler.runAfter(0, internal.item_series.materializeSeries, {
		seriesId,
	});

	return { itemId, seriesId };
}
