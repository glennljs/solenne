"use node";

import { v } from "convex/values";
import Stripe from "stripe";
import { internal } from "./_generated/api";
import { type ActionCtx, action, env } from "./_generated/server";

/**
 * Web subscriptions are processed by Stripe (RevenueCat's web merchant of
 * record uses our own Stripe account). Stripe owns the customer + invoices +
 * payment method, so subscription management lives in the Stripe Customer
 * Portal. RevenueCat's `management_url` for a Stripe subscriber is a portal
 * *login link* that asks the customer to re-authenticate by email.
 *
 * This action mints a Stripe Billing Portal *session* instead — a short-lived,
 * pre-authenticated URL that drops the owner straight into the portal with no
 * login. Changes made there (cancel, switch plan, update card) flow back to
 * RevenueCat via Stripe webhooks → `applyRevenueCatSync`, so nothing desyncs.
 *
 * Returns `{ portalUrl: null }` whenever Stripe isn't configured or no Stripe
 * customer can be resolved (e.g. an App Store subscriber), so the client falls
 * back to RevenueCat's `managementUrl`.
 */

const RETURN_PATH = "/settings?tab=billing";

function resolveReturnUrl(): string | undefined {
	const siteUrl = env.SITE_URL?.trim();
	if (!siteUrl) return undefined;
	return `${siteUrl.replace(/\/+$/, "")}${RETURN_PATH}`;
}

/**
 * Resolve the household's Stripe customer id. We never trust a client-supplied
 * id: the lookup keys (owner email, household id) come from the owner-gated
 * `getPortalContext` query. Email is immediately consistent so it's tried
 * first; metadata search is a best-effort fallback (only hits if checkout
 * metadata propagated to the Stripe customer).
 */
async function resolveStripeCustomerId(
	stripe: Stripe,
	householdId: string,
	ownerEmail: string | undefined,
): Promise<string | null> {
	if (ownerEmail) {
		const byEmail = await stripe.customers.list({
			email: ownerEmail,
			limit: 20,
		});
		let firstSeen: string | null = null;
		for (const customer of byEmail.data) {
			firstSeen ??= customer.id;
			const subs = await stripe.subscriptions.list({
				customer: customer.id,
				status: "all",
				limit: 1,
			});
			if (subs.data.length > 0) return customer.id;
		}
		if (firstSeen) return firstSeen;
	}

	try {
		const search = await stripe.customers.search({
			query: `metadata['householdId']:'${householdId}'`,
			limit: 1,
		});
		if (search.data[0]) return search.data[0].id;
	} catch {
		// Customer search may be unavailable; email lookup above is the primary path.
	}

	return null;
}

export const createBillingPortalSession = action({
	args: {
		householdId: v.optional(v.id("households")),
	},
	returns: v.object({
		portalUrl: v.union(v.string(), v.null()),
	}),
	handler: async (
		ctx: ActionCtx,
		args,
	): Promise<{ portalUrl: string | null }> => {
		const secretKey = env.STRIPE_SECRET_KEY?.trim();
		if (!secretKey) return { portalUrl: null };

		// Auth + ownership are enforced inside this query.
		const context = await ctx.runQuery(internal.billing.getPortalContext, {
			householdId: args.householdId,
		});

		const stripe = new Stripe(secretKey);

		try {
			let customerId = context.stripeCustomerId ?? null;
			if (!customerId) {
				customerId = await resolveStripeCustomerId(
					stripe,
					context.householdId,
					context.ownerEmail,
				);
				if (customerId) {
					await ctx.runMutation(internal.billing.setStripeCustomerId, {
						householdId: context.householdId,
						stripeCustomerId: customerId,
					});
				}
			}
			if (!customerId) return { portalUrl: null };

			const returnUrl = resolveReturnUrl();
			const session = await stripe.billingPortal.sessions.create({
				customer: customerId,
				...(returnUrl ? { return_url: returnUrl } : {}),
			});
			return { portalUrl: session.url };
		} catch (error) {
			console.error("Stripe billing portal session failed", error);
			return { portalUrl: null };
		}
	},
});
