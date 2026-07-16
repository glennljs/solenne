import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalMutation, query } from "./_generated/server";
import { getHouseholdBillingAccess } from "./billing";
import { requireHouseholdMemberForQuery } from "./lib/helpers";

const usageCapValidator = v.union(v.literal("unlimited"), v.number());

export const DEFAULT_EMAIL_PROCESSING_CAP = "unlimited" as const;

type AiMeter = {
	period: string;
	cap: "unlimited" | number;
	completedUnits: number;
	reservedUnits: number;
	remainingUnits: "unlimited" | number;
};

function getUsagePeriod(timestamp: number): string {
	const date = new Date(timestamp);
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, "0");
	return `${year}-${month}`;
}

function getEmailOpKey(messageId: Id<"messages">): string {
	return `email:${messageId}`;
}

async function getHouseholdCap(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
): Promise<"unlimited" | number> {
	const access = await getHouseholdBillingAccess(ctx, householdId);
	return access.caps.email ?? DEFAULT_EMAIL_PROCESSING_CAP;
}

async function getAiUsageForPeriod(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
	period: string,
) {
	return await ctx.db
		.query("householdAiUsage")
		.withIndex("by_householdId_and_period", (q) =>
			q.eq("householdId", householdId).eq("period", period),
		)
		.unique();
}

function toEmailUsageResult(args: { reserved: boolean; meter: AiMeter }) {
	return {
		reserved: args.reserved,
		period: args.meter.period,
		cap: args.meter.cap,
		completedCount: args.meter.completedUnits,
		reservedCount: args.meter.reservedUnits,
	};
}

async function getMessageForEmailUsage(
	ctx: MutationCtx,
	messageId: Id<"messages">,
	expectedHouseholdId?: Id<"households">,
) {
	const message = await ctx.db.get(messageId);
	if (!message) throw new ConvexError("Message not found");
	if (
		expectedHouseholdId !== undefined &&
		message.householdId !== expectedHouseholdId
	) {
		throw new ConvexError("Message does not belong to this household");
	}
	return message;
}

async function patchMessageReserved(
	ctx: MutationCtx,
	message: Doc<"messages">,
	args: {
		period: string;
		nowTs: number;
	},
) {
	if (
		message.usageCountedAt !== undefined ||
		message.usageReservedAt !== undefined
	) {
		return;
	}
	await ctx.db.patch(message._id, {
		usagePeriod: args.period,
		usageReservedAt: args.nowTs,
	});
}

export const reserveEmailProcessingCapacity = internalMutation({
	args: {
		messageId: v.id("messages"),
		householdId: v.id("households"),
		nowTs: v.number(),
	},
	returns: v.object({
		reserved: v.boolean(),
		period: v.string(),
		cap: usageCapValidator,
		completedCount: v.number(),
		reservedCount: v.number(),
	}),
	handler: async (ctx, args) => {
		const message = await getMessageForEmailUsage(
			ctx,
			args.messageId,
			args.householdId,
		);
		const reservation: { reserved: boolean; meter: AiMeter } =
			await ctx.runMutation(internal.ai_usage.reserve, {
				householdId: args.householdId,
				kind: "emailExtraction",
				units: 1,
				opKey: getEmailOpKey(args.messageId),
				nowTs: args.nowTs,
			});
		if (reservation.reserved) {
			await patchMessageReserved(ctx, message, {
				period: reservation.meter.period,
				nowTs: args.nowTs,
			});
		}
		return toEmailUsageResult(reservation);
	},
});

export const completeEmailProcessingUsage = internalMutation({
	args: {
		messageId: v.id("messages"),
		nowTs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const message = await getMessageForEmailUsage(ctx, args.messageId);
		if (message.usageCountedAt !== undefined) return null;
		// Preview extractions never reserve against the plan's email cap (see
		// onMessageIngested) and are funded by the household's preview attempt
		// counter, so they must not be counted against the metered allowance.
		if (message.previewExtraction) return null;

		const period = message.usagePeriod ?? getUsagePeriod(args.nowTs);
		await ctx.runMutation(internal.ai_usage.ensureLegacyReservation, {
			householdId: message.householdId,
			kind: "emailExtraction",
			units: 1,
			opKey: getEmailOpKey(args.messageId),
			period,
			reservedAt: message.usageReservedAt ?? args.nowTs,
			nowTs: args.nowTs,
		});
		await ctx.runMutation(internal.ai_usage.complete, {
			opKey: getEmailOpKey(args.messageId),
			nowTs: args.nowTs,
		});

		await ctx.db.patch(message._id, {
			usagePeriod: period,
			usageReservedAt: undefined,
			usageCountedAt: args.nowTs,
		});
		return null;
	},
});

export const releaseEmailProcessingReservation = internalMutation({
	args: {
		messageId: v.id("messages"),
		nowTs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) return null;

		await ctx.runMutation(internal.ai_usage.release, {
			opKey: getEmailOpKey(args.messageId),
			nowTs: args.nowTs,
		});
		if (message.usageReservedAt === undefined) return null;
		await ctx.db.patch(message._id, {
			usageReservedAt: undefined,
		});
		return null;
	},
});

export const getHouseholdEmailUsage = query({
	args: {
		householdId: v.id("households"),
		nowTs: v.optional(v.number()),
	},
	returns: v.union(
		v.null(),
		v.object({
			householdId: v.id("households"),
			period: v.string(),
			cap: usageCapValidator,
			completedCount: v.number(),
			reservedCount: v.number(),
			remainingCount: v.union(v.literal("unlimited"), v.number()),
		}),
	),
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return null;
		const period = getUsagePeriod(args.nowTs ?? Date.now());
		const usage = await getAiUsageForPeriod(ctx, args.householdId, period);
		const cap = await getHouseholdCap(ctx, args.householdId);
		const completedCount =
			usage?.emailExtractionCompletedUnits ?? usage?.completedUnits ?? 0;
		const reservedCount =
			usage?.emailExtractionReservedUnits ?? usage?.reservedUnits ?? 0;
		return {
			householdId: args.householdId,
			period,
			cap,
			completedCount,
			reservedCount,
			remainingCount:
				cap === "unlimited"
					? ("unlimited" as const)
					: Math.max(0, cap - completedCount - reservedCount),
		};
	},
});

// Counts forwarded emails that were dropped this period because the household hit
// its numeric email cap (status "capped" + a current-period usagePeriod stamp, set
// only by the cap path in ingestion.onMessageIngested — not by entitlement blocks).
// Drives the inbox notice so a cap is never a silent drop.
export const getHouseholdCappedEmailNotice = query({
	args: {
		householdId: v.id("households"),
		nowTs: v.optional(v.number()),
	},
	returns: v.union(
		v.null(),
		v.object({
			period: v.string(),
			cap: usageCapValidator,
			cappedCount: v.number(),
		}),
	),
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return null;
		const period = getUsagePeriod(args.nowTs ?? Date.now());
		const cap = await getHouseholdCap(ctx, args.householdId);
		// Scope to the current period via the compound index so this stays bounded
		// by one month's capped emails rather than every capped message ever (which
		// would grow unbounded across periods).
		const cappedMessages = await ctx.db
			.query("messages")
			.withIndex("by_householdId_and_status_and_usagePeriod", (q) =>
				q
					.eq("householdId", args.householdId)
					.eq("status", "capped")
					.eq("usagePeriod", period),
			)
			.collect();
		return { period, cap, cappedCount: cappedMessages.length };
	},
});
