import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { FORWARDING_SOURCE_KIND } from "./forwarding";
import { extractGmailForwardingVerification } from "./lib/gmail_forwarding_verification";
import { requireUser } from "./lib/helpers";

const forwardingFilterStepOutcome = v.union(
	v.literal("confirmed"),
	v.literal("skipped"),
);

export const getForwardingFilterStepState = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) {
			return {
				applicability: "noHousehold" as const,
			};
		}

		const [membership] = await ctx.db
			.query("householdMembers")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.take(1);
		if (!membership) {
			return {
				applicability: "noHousehold" as const,
			};
		}

		const [user, household, source] = await Promise.all([
			ctx.db.get(userId),
			ctx.db.get(membership.householdId),
			ctx.db
				.query("sources")
				.withIndex("by_householdId_and_kind", (q) =>
					q
						.eq("householdId", membership.householdId)
						.eq("kind", FORWARDING_SOURCE_KIND),
				)
				.unique(),
		]);
		if (!user || !household) {
			return {
				applicability: "noHousehold" as const,
			};
		}

		if (household.createdBy !== userId) {
			return {
				applicability: "notCreator" as const,
			};
		}

		const onboardingCompleted =
			user.forwardingFilterOnboardingStatus !== undefined &&
			user.forwardingFilterOnboardingCompletedAt !== undefined &&
			user.forwardingFilterOnboardingCompletedAt >= household.createdAt;

		const gmailVerification = source?.forwardingAddress
			? ((
					await ctx.db
						.query("messages")
						.withIndex("by_sourceId_and_receivedAt", (q) =>
							q.eq("sourceId", source._id),
						)
						.order("desc")
						.take(10)
				)
					.map((message) => {
						const verification = extractGmailForwardingVerification(message);
						if (!verification) return null;
						return {
							messageId: message._id,
							receivedAt: message.receivedAt,
							subject: message.subject,
							fromAddress: message.fromAddress,
							...verification,
						};
					})
					.find((message) => message !== null) ?? null)
			: null;

		return {
			applicability: onboardingCompleted
				? ("completed" as const)
				: ("pending" as const),
			householdName: household.name,
			forwardingAddress: source?.forwardingAddress,
			gmailVerification,
		};
	},
});

export const completeForwardingFilterStep = mutation({
	args: {
		outcome: forwardingFilterStepOutcome,
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const [membership] = await ctx.db
			.query("householdMembers")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.take(1);
		if (!membership) {
			throw new ConvexError("No household found");
		}

		const household = await ctx.db.get(membership.householdId);
		if (!household || household.createdBy !== userId) {
			throw new ConvexError(
				"Forwarding onboarding is only available to creators",
			);
		}

		const now = Date.now();
		await ctx.db.patch(userId, {
			forwardingFilterOnboardingStatus: args.outcome,
			forwardingFilterOnboardingCompletedAt: now,
			onboardingCompletedAt: now,
		});
		return null;
	},
});
