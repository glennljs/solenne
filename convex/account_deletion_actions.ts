"use node";

import { ConvexError, v } from "convex/values";
import Stripe from "stripe";
import { internal } from "./_generated/api";
import { type ActionCtx, action, env } from "./_generated/server";
import {
	getSubscriptionPeriodEnd,
	listCancellableSubscriptions,
	resolveStripeCustomerId,
} from "./lib/stripe_billing";

const deletionModeValidator = v.union(
	v.literal("immediate"),
	v.literal("period_end"),
);

const deletionResultValidator = v.union(
	v.object({ kind: v.literal("deletion_started") }),
	v.object({
		kind: v.literal("deletion_scheduled"),
		deletionAt: v.number(),
	}),
);

type DeletionResult =
	| { kind: "deletion_started" }
	| { kind: "deletion_scheduled"; deletionAt: number };

export const requestAccountDeletion = action({
	args: { mode: deletionModeValidator },
	returns: deletionResultValidator,
	handler: async (ctx: ActionCtx, args): Promise<DeletionResult> => {
		const context = await ctx.runQuery(
			internal.users.getAccountDeletionContext,
			{},
		);
		if (context.billingContexts.length === 0) {
			await ctx.runMutation(internal.users.beginAccountDeletionFromPreflight, {
				userId: context.userId,
			});
			return { kind: "deletion_started" };
		}

		if (
			context.billingContexts.some(
				(billingContext) => billingContext.managedVia !== "web",
			)
		) {
			throw new ConvexError(
				"Cancel the App Store subscription before deleting this account.",
			);
		}

		const secretKey = env.STRIPE_SECRET_KEY?.trim();
		if (!secretKey) {
			throw new ConvexError(
				"Subscription cancellation is temporarily unavailable. Your account was not deleted.",
			);
		}
		const stripe = new Stripe(secretKey);
		let deletionAt = 0;

		try {
			for (const billingContext of context.billingContexts) {
				let customerId = billingContext.stripeCustomerId ?? null;
				if (!customerId) {
					customerId = await resolveStripeCustomerId(
						stripe,
						billingContext.householdId,
						billingContext.ownerEmail,
					);
					if (customerId) {
						await ctx.runMutation(internal.billing.setStripeCustomerId, {
							householdId: billingContext.householdId,
							stripeCustomerId: customerId,
						});
					}
				}
				if (!customerId) {
					throw new Error("Stripe customer not found");
				}

				const subscriptions = await listCancellableSubscriptions(
					stripe,
					customerId,
				);
				for (const subscription of subscriptions) {
					if (args.mode === "immediate") {
						await stripe.subscriptions.cancel(subscription.id);
						continue;
					}
					const updated = subscription.cancel_at_period_end
						? subscription
						: await stripe.subscriptions.update(subscription.id, {
								cancel_at_period_end: true,
							});
					const periodEnd = getSubscriptionPeriodEnd(updated);
					if (periodEnd) deletionAt = Math.max(deletionAt, periodEnd * 1000);
				}

				if (args.mode === "period_end") {
					deletionAt = Math.max(
						deletionAt,
						billingContext.currentPeriodEnd ?? 0,
					);
					if (
						subscriptions.length === 0 &&
						billingContext.willRenew !== false
					) {
						throw new Error("Active Stripe subscription not found");
					}
				}
			}
		} catch (error) {
			console.error("Stripe account-deletion preflight failed", error);
			throw new ConvexError(
				"We could not cancel your subscription, so your account was not deleted. Please try again.",
			);
		}

		if (args.mode === "period_end" && deletionAt > Date.now()) {
			await ctx.runMutation(
				internal.users.scheduleAccountDeletionFromPreflight,
				{
					userId: context.userId,
					deletionAt,
				},
			);
			return { kind: "deletion_scheduled", deletionAt };
		}

		await ctx.runMutation(internal.users.beginAccountDeletionFromPreflight, {
			userId: context.userId,
		});
		return { kind: "deletion_started" };
	},
});
