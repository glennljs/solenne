import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalMutation, query } from "./_generated/server";
import { getHouseholdBillingAccess } from "./billing";
import { requireHouseholdMemberForQuery } from "./lib/helpers";

const ESTIMATED_MONTHLY_REVENUE_USD = 9;
const EVENT_SCAN_LIMIT = 512;
const COST_SCAN_LIMIT = 1024;

const billingMetricEventNameValidator = v.union(
	v.literal("checkout_prepared"),
	v.literal("forwarding_activated"),
	v.literal("first_email_received"),
	v.literal("first_useful_email_processed"),
	v.literal("first_suggestion_accepted"),
	v.literal("unpaid_inbound_skipped"),
	v.literal("trial_started"),
	v.literal("trial_converted"),
	v.literal("billing_recovered"),
	v.literal("subscription_lapsed"),
	v.literal("subscription_canceled"),
	v.literal("billing_sync_failed"),
	v.literal("restore_conflict_detected"),
	v.literal("refund_recorded"),
);
const billingMetricEventSourceValidator = v.union(
	v.literal("convex"),
	v.literal("revenuecat"),
);
const billingCostFeatureValidator = v.union(
	v.literal("email_extraction"),
	v.literal("attachment_extraction"),
	v.literal("quickcreate_parse"),
	v.literal("assistant_chat"),
);
const billingMetricValueValidator = v.union(
	v.string(),
	v.number(),
	v.boolean(),
);

type BillingMetricEventName = Doc<"billingMetricEvents">["name"];
type BillingMetricEventSource = Doc<"billingMetricEvents">["source"];
type BillingMetricMetadata = Record<string, string | number | boolean>;

type RecordMetricEventArgs = {
	householdId: Id<"households">;
	name: BillingMetricEventName;
	source: BillingMetricEventSource;
	idempotencyKey: string;
	createdAt: number;
	userId?: Id<"users">;
	revenueCatAppUserId?: string;
	value?: number;
	metadata?: BillingMetricMetadata;
};

export function getBillingMetricsPeriod(timestamp: number): string {
	const date = new Date(timestamp);
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, "0");
	return `${year}-${month}`;
}

function getBillingMetricsWeek(timestamp: number): string {
	const date = new Date(timestamp);
	const utcDate = Date.UTC(
		date.getUTCFullYear(),
		date.getUTCMonth(),
		date.getUTCDate(),
	);
	const day = new Date(utcDate).getUTCDay() || 7;
	const thursday = utcDate + (4 - day) * 24 * 60 * 60 * 1000;
	const yearStart = Date.UTC(new Date(thursday).getUTCFullYear(), 0, 1);
	const week = Math.ceil(((thursday - yearStart) / 86_400_000 + 1) / 7);
	return `${new Date(thursday).getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

async function getEventByIdempotencyKey(
	ctx: QueryCtx | MutationCtx,
	idempotencyKey: string,
) {
	return await ctx.db
		.query("billingMetricEvents")
		.withIndex("by_idempotencyKey", (q) =>
			q.eq("idempotencyKey", idempotencyKey),
		)
		.unique();
}

async function getCostEventByIdempotencyKey(
	ctx: QueryCtx | MutationCtx,
	idempotencyKey: string,
) {
	return await ctx.db
		.query("billingCostEvents")
		.withIndex("by_idempotencyKey", (q) =>
			q.eq("idempotencyKey", idempotencyKey),
		)
		.unique();
}

function countEvents(
	events: Doc<"billingMetricEvents">[],
	name: BillingMetricEventName,
): number {
	return events.filter((event) => event.name === name).length;
}

function firstEventAt(
	events: Doc<"billingMetricEvents">[],
	name: BillingMetricEventName,
): number | undefined {
	return events
		.filter((event) => event.name === name)
		.map((event) => event.createdAt)
		.sort((left, right) => left - right)[0];
}

function getEstimatedRevenueUsd(
	status: Doc<"householdBillingAccess">["status"],
) {
	return status === "active" ? ESTIMATED_MONTHLY_REVENUE_USD : 0;
}

function serializeSnapshot(snapshot: Doc<"billingMetricsSnapshots">) {
	return {
		householdId: snapshot.householdId,
		period: snapshot.period,
		plan: snapshot.plan,
		status: snapshot.status,
		source: snapshot.source,
		entitlementActive: snapshot.entitlementActive,
		emailProcessedCount: snapshot.emailProcessedCount,
		imageProcessedCount: snapshot.imageProcessedCount,
		aiRequestCount: snapshot.aiRequestCount,
		providerCostUsd: snapshot.providerCostUsd,
		estimatedMonthlyRevenueUsd: snapshot.estimatedMonthlyRevenueUsd,
		estimatedGrossMarginUsd: snapshot.estimatedGrossMarginUsd,
		checkoutPreparedCount: snapshot.checkoutPreparedCount,
		trialStartedCount: snapshot.trialStartedCount,
		trialConvertedCount: snapshot.trialConvertedCount,
		unpaidInboundSkipCount: snapshot.unpaidInboundSkipCount,
		supportSignalCount: snapshot.supportSignalCount,
		forwardingActivatedAt: snapshot.forwardingActivatedAt,
		firstEmailReceivedAt: snapshot.firstEmailReceivedAt,
		firstUsefulEmailProcessedAt: snapshot.firstUsefulEmailProcessedAt,
		firstSuggestionAcceptedAt: snapshot.firstSuggestionAcceptedAt,
		trialStartedAt: snapshot.trialStartedAt,
		trialStartWeek: snapshot.trialStartWeek,
		updatedAt: snapshot.updatedAt,
	};
}

export async function refreshBillingMetricsSnapshotForMutation(
	ctx: MutationCtx,
	args: {
		householdId: Id<"households">;
		period: string;
		nowTs: number;
	},
) {
	const access = await getHouseholdBillingAccess(
		ctx,
		args.householdId,
		args.nowTs,
	);
	const [aiUsage, imageUsage] = await Promise.all([
		ctx.db
			.query("householdAiUsage")
			.withIndex("by_householdId_and_period", (q) =>
				q.eq("householdId", args.householdId).eq("period", args.period),
			)
			.unique(),
		ctx.db
			.query("householdImageUsage")
			.withIndex("by_householdId_and_period", (q) =>
				q.eq("householdId", args.householdId).eq("period", args.period),
			)
			.unique(),
	]);
	const [events, costEvents] = await Promise.all([
		ctx.db
			.query("billingMetricEvents")
			.withIndex("by_householdId_and_period", (q) =>
				q.eq("householdId", args.householdId).eq("period", args.period),
			)
			.take(EVENT_SCAN_LIMIT),
		ctx.db
			.query("billingCostEvents")
			.withIndex("by_householdId_and_period", (q) =>
				q.eq("householdId", args.householdId).eq("period", args.period),
			)
			.take(COST_SCAN_LIMIT),
	]);

	const providerCostUsd = costEvents.reduce(
		(total, event) => total + event.totalCostUsd,
		0,
	);
	const estimatedMonthlyRevenueUsd = getEstimatedRevenueUsd(access.status);
	const trialStartedAt = firstEventAt(events, "trial_started");
	const firstUsefulEmailProcessedAt = firstEventAt(
		events,
		"first_useful_email_processed",
	);
	const snapshot = {
		householdId: args.householdId,
		period: args.period,
		plan: access.plan,
		status: access.status,
		source: access.source,
		entitlementActive: access.entitlementActive,
		emailProcessedCount:
			aiUsage?.emailExtractionCompletedUnits ?? aiUsage?.completedUnits ?? 0,
		imageProcessedCount: imageUsage?.completedCount ?? 0,
		aiRequestCount:
			aiUsage?.aiRequestCompletedUnits ?? aiUsage?.completedUnits ?? 0,
		providerCostUsd,
		estimatedMonthlyRevenueUsd,
		estimatedGrossMarginUsd: estimatedMonthlyRevenueUsd - providerCostUsd,
		checkoutPreparedCount: countEvents(events, "checkout_prepared"),
		trialStartedCount: countEvents(events, "trial_started"),
		trialConvertedCount: countEvents(events, "trial_converted"),
		unpaidInboundSkipCount: countEvents(events, "unpaid_inbound_skipped"),
		supportSignalCount:
			countEvents(events, "billing_sync_failed") +
			countEvents(events, "restore_conflict_detected") +
			countEvents(events, "refund_recorded") +
			countEvents(events, "unpaid_inbound_skipped"),
		forwardingActivatedAt: firstEventAt(events, "forwarding_activated"),
		firstEmailReceivedAt: firstEventAt(events, "first_email_received"),
		firstUsefulEmailProcessedAt,
		firstSuggestionAcceptedAt: firstEventAt(
			events,
			"first_suggestion_accepted",
		),
		trialStartedAt,
		trialStartWeek:
			trialStartedAt === undefined
				? undefined
				: getBillingMetricsWeek(trialStartedAt),
		updatedAt: args.nowTs,
	};

	const existing = await ctx.db
		.query("billingMetricsSnapshots")
		.withIndex("by_householdId_and_period", (q) =>
			q.eq("householdId", args.householdId).eq("period", args.period),
		)
		.unique();
	if (existing) {
		await ctx.db.patch(existing._id, snapshot);
		return existing._id;
	}
	return await ctx.db.insert("billingMetricsSnapshots", snapshot);
}

export async function recordBillingMetricEventForMutation(
	ctx: MutationCtx,
	args: RecordMetricEventArgs,
) {
	if (!args.idempotencyKey.trim()) {
		throw new ConvexError("Metric event idempotency key is required");
	}
	const existing = await getEventByIdempotencyKey(ctx, args.idempotencyKey);
	const period = getBillingMetricsPeriod(args.createdAt);
	if (existing) {
		await refreshBillingMetricsSnapshotForMutation(ctx, {
			householdId: existing.householdId,
			period: existing.period,
			nowTs: args.createdAt,
		});
		return { inserted: false, eventId: existing._id };
	}

	const eventId = await ctx.db.insert("billingMetricEvents", {
		householdId: args.householdId,
		userId: args.userId,
		revenueCatAppUserId: args.revenueCatAppUserId,
		name: args.name,
		source: args.source,
		period,
		idempotencyKey: args.idempotencyKey,
		value: args.value,
		metadata: args.metadata,
		createdAt: args.createdAt,
	});
	await refreshBillingMetricsSnapshotForMutation(ctx, {
		householdId: args.householdId,
		period,
		nowTs: args.createdAt,
	});
	return { inserted: true, eventId };
}

// Best-effort variant for call sites embedded in critical, user-facing mutations
// (household creation, forwarding activation, candidate approval, ingestion). A
// metrics/snapshot failure must never roll back the action that triggered it, so
// the write is swallowed and logged rather than propagated. Convex commits the
// surrounding transaction once the handler returns normally; any partial metric
// write here is idempotent on `idempotencyKey`.
export async function safeRecordBillingMetricEventForMutation(
	ctx: MutationCtx,
	args: RecordMetricEventArgs,
) {
	try {
		return await recordBillingMetricEventForMutation(ctx, args);
	} catch (error) {
		console.error("[billing-metrics] failed to record metric event", {
			name: args.name,
			idempotencyKey: args.idempotencyKey,
			error: error instanceof Error ? error.message : String(error),
		});
		return { inserted: false as const };
	}
}

export const recordEvent = internalMutation({
	args: {
		householdId: v.id("households"),
		name: billingMetricEventNameValidator,
		source: billingMetricEventSourceValidator,
		idempotencyKey: v.string(),
		createdAt: v.optional(v.number()),
		userId: v.optional(v.id("users")),
		revenueCatAppUserId: v.optional(v.string()),
		value: v.optional(v.number()),
		metadata: v.optional(v.record(v.string(), billingMetricValueValidator)),
	},
	returns: v.object({
		inserted: v.boolean(),
		eventId: v.id("billingMetricEvents"),
	}),
	handler: async (ctx, args) =>
		await recordBillingMetricEventForMutation(ctx, {
			...args,
			createdAt: args.createdAt ?? Date.now(),
		}),
});

export const recordActivationMilestone = internalMutation({
	args: {
		householdId: v.id("households"),
		name: v.union(
			v.literal("forwarding_activated"),
			v.literal("first_email_received"),
			v.literal("first_useful_email_processed"),
			v.literal("first_suggestion_accepted"),
		),
		createdAt: v.optional(v.number()),
		metadata: v.optional(v.record(v.string(), billingMetricValueValidator)),
	},
	returns: v.object({
		inserted: v.boolean(),
		eventId: v.id("billingMetricEvents"),
	}),
	handler: async (ctx, args) => {
		const createdAt = args.createdAt ?? Date.now();
		return await recordBillingMetricEventForMutation(ctx, {
			householdId: args.householdId,
			name: args.name,
			source: "convex",
			idempotencyKey: `${args.name}:${args.householdId}`,
			createdAt,
			metadata: args.metadata,
		});
	},
});

export const recordProviderCost = internalMutation({
	args: {
		householdId: v.id("households"),
		feature: billingCostFeatureValidator,
		provider: v.string(),
		model: v.string(),
		idempotencyKey: v.string(),
		createdAt: v.optional(v.number()),
		inputTokens: v.optional(v.number()),
		outputTokens: v.optional(v.number()),
		totalCostUsd: v.optional(v.number()),
	},
	returns: v.object({
		inserted: v.boolean(),
		eventId: v.optional(v.id("billingCostEvents")),
	}),
	handler: async (ctx, args) => {
		if (args.totalCostUsd === undefined || args.totalCostUsd < 0) {
			return { inserted: false };
		}
		if (!Number.isFinite(args.totalCostUsd)) {
			return { inserted: false };
		}
		if (!args.idempotencyKey.trim()) {
			throw new ConvexError("Cost event idempotency key is required");
		}
		const existing = await getCostEventByIdempotencyKey(
			ctx,
			args.idempotencyKey,
		);
		const createdAt = args.createdAt ?? Date.now();
		const period = getBillingMetricsPeriod(createdAt);
		if (existing) {
			await refreshBillingMetricsSnapshotForMutation(ctx, {
				householdId: existing.householdId,
				period: existing.period,
				nowTs: createdAt,
			});
			return { inserted: false, eventId: existing._id };
		}
		const eventId = await ctx.db.insert("billingCostEvents", {
			householdId: args.householdId,
			period,
			feature: args.feature,
			provider: args.provider,
			model: args.model,
			inputTokens: args.inputTokens,
			outputTokens: args.outputTokens,
			totalCostUsd: args.totalCostUsd,
			idempotencyKey: args.idempotencyKey,
			createdAt,
		});
		await refreshBillingMetricsSnapshotForMutation(ctx, {
			householdId: args.householdId,
			period,
			nowTs: createdAt,
		});
		return { inserted: true, eventId };
	},
});

export const refreshHouseholdSnapshot = internalMutation({
	args: {
		householdId: v.id("households"),
		period: v.optional(v.string()),
		nowTs: v.optional(v.number()),
	},
	returns: v.id("billingMetricsSnapshots"),
	handler: async (ctx, args) => {
		const nowTs = args.nowTs ?? Date.now();
		return await refreshBillingMetricsSnapshotForMutation(ctx, {
			householdId: args.householdId,
			period: args.period ?? getBillingMetricsPeriod(nowTs),
			nowTs,
		});
	},
});

export const getHouseholdSnapshot = query({
	args: {
		householdId: v.id("households"),
		period: v.optional(v.string()),
		nowTs: v.optional(v.number()),
	},
	returns: v.union(
		v.null(),
		v.object({
			householdId: v.id("households"),
			period: v.string(),
			plan: v.union(
				v.literal("household"),
				v.literal("comp"),
				v.literal("none"),
			),
			status: v.union(
				v.literal("trialing"),
				v.literal("active"),
				v.literal("in_grace"),
				v.literal("expired"),
				v.literal("canceled"),
				v.literal("none"),
			),
			source: v.union(v.literal("revenuecat"), v.literal("manual_comp")),
			entitlementActive: v.boolean(),
			emailProcessedCount: v.number(),
			imageProcessedCount: v.number(),
			aiRequestCount: v.number(),
			providerCostUsd: v.number(),
			estimatedMonthlyRevenueUsd: v.number(),
			estimatedGrossMarginUsd: v.number(),
			checkoutPreparedCount: v.number(),
			trialStartedCount: v.number(),
			trialConvertedCount: v.number(),
			unpaidInboundSkipCount: v.number(),
			supportSignalCount: v.number(),
			forwardingActivatedAt: v.optional(v.number()),
			firstEmailReceivedAt: v.optional(v.number()),
			firstUsefulEmailProcessedAt: v.optional(v.number()),
			firstSuggestionAcceptedAt: v.optional(v.number()),
			trialStartedAt: v.optional(v.number()),
			trialStartWeek: v.optional(v.string()),
			updatedAt: v.number(),
		}),
	),
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return null;
		const period =
			args.period ?? getBillingMetricsPeriod(args.nowTs ?? Date.now());
		const snapshot = await ctx.db
			.query("billingMetricsSnapshots")
			.withIndex("by_householdId_and_period", (q) =>
				q.eq("householdId", args.householdId).eq("period", period),
			)
			.unique();
		return snapshot ? serializeSnapshot(snapshot) : null;
	},
});
