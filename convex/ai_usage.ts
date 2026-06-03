import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalMutation, query } from "./_generated/server";
import { requireHouseholdMember } from "./lib/helpers";

const usageCapValidator = v.union(v.literal("unlimited"), v.number());
const aiUsageKind = v.union(
	v.literal("emailExtraction"),
	v.literal("nlCreate"),
	v.literal("chatTurn"),
);

type Meter = {
	period: string;
	cap: "unlimited" | number;
	completedUnits: number;
	reservedUnits: number;
	remainingUnits: "unlimited" | number;
};

export function getUsagePeriod(timestamp: number): string {
	const date = new Date(timestamp);
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, "0");
	return `${year}-${month}`;
}

function calculateRemainingUnits(
	cap: "unlimited" | number,
	completedUnits: number,
	reservedUnits: number,
): "unlimited" | number {
	if (cap === "unlimited") return "unlimited";
	return Math.max(0, cap - completedUnits - reservedUnits);
}

function serializeMeter(
	usage: Doc<"householdAiUsage">,
	cap: "unlimited" | number,
): Meter {
	return {
		period: usage.period,
		cap,
		completedUnits: usage.completedUnits,
		reservedUnits: usage.reservedUnits,
		remainingUnits: calculateRemainingUnits(
			cap,
			usage.completedUnits,
			usage.reservedUnits,
		),
	};
}

async function getHouseholdCap(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
): Promise<"unlimited" | number> {
	const household = await ctx.db.get(householdId);
	return household?.aiUsageCap ?? household?.emailProcessingCap ?? "unlimited";
}

async function getUsageForPeriod(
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

	const usageId = await ctx.db.insert("householdAiUsage", {
		householdId: args.householdId,
		period: args.period,
		completedUnits: 0,
		reservedUnits: 0,
		createdAt: args.nowTs,
		updatedAt: args.nowTs,
	});
	const usage = await ctx.db.get(usageId);
	if (!usage) throw new ConvexError("Failed to create AI usage record");
	return usage;
}

function canReserve(
	usage: Doc<"householdAiUsage">,
	cap: "unlimited" | number,
	units: number,
): boolean {
	if (cap === "unlimited") return true;
	return usage.completedUnits + usage.reservedUnits + units <= cap;
}

async function getReservationByOpKey(ctx: MutationCtx, opKey: string) {
	return await ctx.db
		.query("aiUsageReservations")
		.withIndex("by_opKey", (q) => q.eq("opKey", opKey))
		.unique();
}

export const ensureLegacyReservation = internalMutation({
	args: {
		householdId: v.id("households"),
		kind: aiUsageKind,
		units: v.number(),
		opKey: v.string(),
		period: v.string(),
		reservedAt: v.number(),
		nowTs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		if (!Number.isFinite(args.units) || args.units <= 0) {
			throw new ConvexError("Usage units must be positive");
		}

		const existingReservation = await getReservationByOpKey(ctx, args.opKey);
		if (
			existingReservation &&
			(existingReservation.householdId !== args.householdId ||
				existingReservation.kind !== args.kind ||
				existingReservation.units !== args.units)
		) {
			throw new ConvexError("AI usage op key conflict");
		}
		if (existingReservation) {
			return null;
		}

		await ensureUsageForPeriod(ctx, {
			householdId: args.householdId,
			period: args.period,
			nowTs: args.nowTs,
		});
		await ctx.db.insert("aiUsageReservations", {
			opKey: args.opKey,
			householdId: args.householdId,
			period: args.period,
			kind: args.kind,
			units: args.units,
			status: "reserved",
			reservedAt: args.reservedAt,
		});
		return null;
	},
});

export const reserve = internalMutation({
	args: {
		householdId: v.id("households"),
		kind: aiUsageKind,
		units: v.number(),
		opKey: v.string(),
		nowTs: v.number(),
	},
	returns: v.object({
		reserved: v.boolean(),
		meter: v.object({
			period: v.string(),
			cap: usageCapValidator,
			completedUnits: v.number(),
			reservedUnits: v.number(),
			remainingUnits: v.union(v.literal("unlimited"), v.number()),
		}),
	}),
	handler: async (ctx, args) => {
		if (!Number.isFinite(args.units) || args.units <= 0) {
			throw new ConvexError("Usage units must be positive");
		}

		const existingReservation = await getReservationByOpKey(ctx, args.opKey);
		if (
			existingReservation &&
			(existingReservation.householdId !== args.householdId ||
				existingReservation.kind !== args.kind ||
				existingReservation.units !== args.units)
		) {
			throw new ConvexError("AI usage op key conflict");
		}

		const cap = await getHouseholdCap(ctx, args.householdId);
		const period = existingReservation?.period ?? getUsagePeriod(args.nowTs);
		const usage = await ensureUsageForPeriod(ctx, {
			householdId: args.householdId,
			period,
			nowTs: args.nowTs,
		});

		if (
			existingReservation?.status === "reserved" ||
			existingReservation?.status === "counted"
		) {
			return {
				reserved: true,
				meter: serializeMeter(usage, cap),
			};
		}

		if (!canReserve(usage, cap, args.units)) {
			return {
				reserved: false,
				meter: serializeMeter(usage, cap),
			};
		}

		if (existingReservation) {
			await ctx.db.patch(existingReservation._id, {
				status: "reserved",
				reservedAt: args.nowTs,
				countedAt: undefined,
				releasedAt: undefined,
			});
		} else {
			await ctx.db.insert("aiUsageReservations", {
				opKey: args.opKey,
				householdId: args.householdId,
				period,
				kind: args.kind,
				units: args.units,
				status: "reserved",
				reservedAt: args.nowTs,
			});
		}

		const reservedUnits = usage.reservedUnits + args.units;
		await ctx.db.patch(usage._id, {
			reservedUnits,
			updatedAt: args.nowTs,
		});
		return {
			reserved: true,
			meter: serializeMeter({ ...usage, reservedUnits }, cap),
		};
	},
});

export const complete = internalMutation({
	args: {
		opKey: v.string(),
		nowTs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const reservation = await getReservationByOpKey(ctx, args.opKey);
		if (!reservation || reservation.status !== "reserved") {
			return null;
		}

		const usage = await ensureUsageForPeriod(ctx, {
			householdId: reservation.householdId,
			period: reservation.period,
			nowTs: args.nowTs,
		});
		await ctx.db.patch(usage._id, {
			completedUnits: usage.completedUnits + reservation.units,
			reservedUnits: Math.max(0, usage.reservedUnits - reservation.units),
			updatedAt: args.nowTs,
		});
		await ctx.db.patch(reservation._id, {
			status: "counted",
			countedAt: args.nowTs,
		});
		return null;
	},
});

export const release = internalMutation({
	args: {
		opKey: v.string(),
		nowTs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const reservation = await getReservationByOpKey(ctx, args.opKey);
		if (!reservation || reservation.status !== "reserved") {
			return null;
		}

		const usage = await getUsageForPeriod(
			ctx,
			reservation.householdId,
			reservation.period,
		);
		if (usage) {
			await ctx.db.patch(usage._id, {
				reservedUnits: Math.max(0, usage.reservedUnits - reservation.units),
				updatedAt: args.nowTs,
			});
		}
		await ctx.db.patch(reservation._id, {
			status: "released",
			releasedAt: args.nowTs,
		});
		return null;
	},
});

export const getHouseholdAiUsage = query({
	args: {
		householdId: v.id("households"),
		nowTs: v.optional(v.number()),
	},
	returns: v.object({
		householdId: v.id("households"),
		period: v.string(),
		cap: usageCapValidator,
		completedUnits: v.number(),
		reservedUnits: v.number(),
		remainingUnits: v.union(v.literal("unlimited"), v.number()),
	}),
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const period = getUsagePeriod(args.nowTs ?? Date.now());
		const usage = await getUsageForPeriod(ctx, args.householdId, period);
		const cap = await getHouseholdCap(ctx, args.householdId);
		return {
			householdId: args.householdId,
			period,
			cap,
			completedUnits: usage?.completedUnits ?? 0,
			reservedUnits: usage?.reservedUnits ?? 0,
			remainingUnits: calculateRemainingUnits(
				cap,
				usage?.completedUnits ?? 0,
				usage?.reservedUnits ?? 0,
			),
		};
	},
});
