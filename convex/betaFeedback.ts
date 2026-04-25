import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./lib/helpers";

const ACTIVE_USE_DELAY_MS = 72 * 60 * 60 * 1000;
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_DISMISSALS = 2;

export const getBetaFeedbackPrompt = query({
	args: {},
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (!user) return { shouldShow: false } as const;

		if (user.betaFeedbackSubmittedAt !== undefined) {
			return { shouldShow: false } as const;
		}
		if ((user.betaFeedbackDismissCount ?? 0) >= MAX_DISMISSALS) {
			return { shouldShow: false } as const;
		}

		const onboardedAt = user.onboardingCompletedAt;
		if (onboardedAt === undefined) return { shouldShow: false } as const;

		const now = Date.now();
		if (now - onboardedAt < ACTIVE_USE_DELAY_MS) {
			return { shouldShow: false } as const;
		}
		if ((user.betaFeedbackSnoozedUntil ?? 0) > now) {
			return { shouldShow: false } as const;
		}

		return { shouldShow: true } as const;
	},
});

export const submitBetaFeedback = mutation({
	args: {
		rating: v.number(),
		comment: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		if (!Number.isInteger(args.rating) || args.rating < 1 || args.rating > 5) {
			throw new ConvexError("Rating must be an integer 1-5");
		}
		const user = await ctx.db.get(userId);
		if (!user) throw new ConvexError("User not found");
		if (user.betaFeedbackSubmittedAt !== undefined) return null;

		const trimmed = args.comment?.trim();
		const now = Date.now();
		await ctx.db.insert("betaFeedback", {
			userId,
			rating: args.rating,
			comment: trimmed && trimmed.length > 0 ? trimmed : undefined,
			submittedAt: now,
		});
		await ctx.db.patch(userId, { betaFeedbackSubmittedAt: now });
		return null;
	},
});

export const dismissBetaFeedbackPrompt = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (!user) return null;
		if (user.betaFeedbackSubmittedAt !== undefined) return null;

		const now = Date.now();
		await ctx.db.patch(userId, {
			betaFeedbackDismissCount: (user.betaFeedbackDismissCount ?? 0) + 1,
			betaFeedbackSnoozedUntil: now + SNOOZE_MS,
		});
		return null;
	},
});
