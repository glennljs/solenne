import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalMutation, query } from "./_generated/server";
import { requireHouseholdMember } from "./lib/helpers";

const usageCapValidator = v.union(v.literal("unlimited"), v.number());

export const DEFAULT_EMAIL_PROCESSING_CAP = "unlimited" as const;

function getUsagePeriod(timestamp: number): string {
	const date = new Date(timestamp);
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, "0");
	return `${year}-${month}`;
}

async function getHouseholdCap(
	ctx: QueryCtx,
	householdId: Id<"households">,
): Promise<"unlimited" | number> {
	const household = await ctx.db.get(householdId);
	return household?.emailProcessingCap ?? DEFAULT_EMAIL_PROCESSING_CAP;
}

async function getUsageForPeriod(
	ctx: MutationCtx,
	householdId: Id<"households">,
	period: string,
) {
	return await ctx.db
		.query("householdEmailUsage")
		.withIndex("by_householdId_and_period", (q) =>
			q.eq("householdId", householdId).eq("period", period),
		)
		.unique();
}

async function ensureUsageForPeriod(
	ctx: MutationCtx,
	args: {
		householdId: Id<"households">;
		period: string;
		nowTs: number;
	},
) {
	const existing = await getUsageForPeriod(ctx, args.householdId, args.period);
	if (existing) return existing;

	const usageId = await ctx.db.insert("householdEmailUsage", {
		householdId: args.householdId,
		period: args.period,
		completedCount: 0,
		reservedCount: 0,
		createdAt: args.nowTs,
		updatedAt: args.nowTs,
	});
	const usage = await ctx.db.get(usageId);
	if (!usage) throw new ConvexError("Failed to create email usage record");
	return usage;
}

function canReserve(
	usage: Doc<"householdEmailUsage">,
	cap: "unlimited" | number,
): boolean {
	if (cap === "unlimited") return true;
	return usage.completedCount + usage.reservedCount < cap;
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
		const message = await ctx.db.get(args.messageId);
		if (!message) throw new ConvexError("Message not found");
		if (message.householdId !== args.householdId) {
			throw new ConvexError("Message does not belong to this household");
		}
		const cap = await getHouseholdCap(ctx, args.householdId);

		if (message.usageCountedAt !== undefined) {
			const period = message.usagePeriod ?? getUsagePeriod(args.nowTs);
			const usage = await ensureUsageForPeriod(ctx, {
				householdId: args.householdId,
				period,
				nowTs: args.nowTs,
			});
			return {
				reserved: true,
				period,
				cap,
				completedCount: usage.completedCount,
				reservedCount: usage.reservedCount,
			};
		}
		if (message.usageReservedAt !== undefined && message.usagePeriod) {
			const usage = await ensureUsageForPeriod(ctx, {
				householdId: args.householdId,
				period: message.usagePeriod,
				nowTs: args.nowTs,
			});
			return {
				reserved: true,
				period: message.usagePeriod,
				cap,
				completedCount: usage.completedCount,
				reservedCount: usage.reservedCount,
			};
		}

		const period = getUsagePeriod(args.nowTs);
		const usage = await ensureUsageForPeriod(ctx, {
			householdId: args.householdId,
			period,
			nowTs: args.nowTs,
		});
		if (!canReserve(usage, cap)) {
			return {
				reserved: false,
				period,
				cap,
				completedCount: usage.completedCount,
				reservedCount: usage.reservedCount,
			};
		}

		await ctx.db.patch(usage._id, {
			reservedCount: usage.reservedCount + 1,
			updatedAt: args.nowTs,
		});
		await ctx.db.patch(message._id, {
			usagePeriod: period,
			usageReservedAt: args.nowTs,
		});
		return {
			reserved: true,
			period,
			cap,
			completedCount: usage.completedCount,
			reservedCount: usage.reservedCount + 1,
		};
	},
});

export const completeEmailProcessingUsage = internalMutation({
	args: {
		messageId: v.id("messages"),
		nowTs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) throw new ConvexError("Message not found");
		if (message.usageCountedAt !== undefined) return null;

		const period = message.usagePeriod ?? getUsagePeriod(args.nowTs);
		const usage = await ensureUsageForPeriod(ctx, {
			householdId: message.householdId,
			period,
			nowTs: args.nowTs,
		});
		await ctx.db.patch(usage._id, {
			completedCount: usage.completedCount + 1,
			reservedCount:
				message.usageReservedAt !== undefined
					? Math.max(0, usage.reservedCount - 1)
					: usage.reservedCount,
			updatedAt: args.nowTs,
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
		if (!message || message.usageReservedAt === undefined) return null;
		const period = message.usagePeriod ?? getUsagePeriod(args.nowTs);
		const usage = await getUsageForPeriod(ctx, message.householdId, period);
		if (usage) {
			await ctx.db.patch(usage._id, {
				reservedCount: Math.max(0, usage.reservedCount - 1),
				updatedAt: args.nowTs,
			});
		}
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
	returns: v.object({
		householdId: v.id("households"),
		period: v.string(),
		cap: usageCapValidator,
		completedCount: v.number(),
		reservedCount: v.number(),
		remainingCount: v.union(v.literal("unlimited"), v.number()),
	}),
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const period = getUsagePeriod(args.nowTs ?? Date.now());
		const usage = await ctx.db
			.query("householdEmailUsage")
			.withIndex("by_householdId_and_period", (q) =>
				q.eq("householdId", args.householdId).eq("period", period),
			)
			.unique();
		const cap = await getHouseholdCap(ctx, args.householdId);
		const completedCount = usage?.completedCount ?? 0;
		const reservedCount = usage?.reservedCount ?? 0;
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
