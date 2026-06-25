import type Stripe from "stripe";

const CANCELLABLE_SUBSCRIPTION_STATUSES = new Set<Stripe.Subscription.Status>([
	"active",
	"past_due",
	"paused",
	"trialing",
	"unpaid",
]);

export async function resolveStripeCustomerId(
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
			const subscriptions = await stripe.subscriptions.list({
				customer: customer.id,
				status: "all",
				limit: 1,
			});
			if (subscriptions.data.length > 0) return customer.id;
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
		// Customer search may be unavailable; email lookup is the primary path.
	}

	return null;
}

export async function listCancellableSubscriptions(
	stripe: Stripe,
	customerId: string,
): Promise<Stripe.Subscription[]> {
	const subscriptions = await stripe.subscriptions.list({
		customer: customerId,
		status: "all",
		limit: 100,
	});
	return subscriptions.data.filter((subscription) =>
		CANCELLABLE_SUBSCRIPTION_STATUSES.has(subscription.status),
	);
}

export function getSubscriptionPeriodEnd(
	subscription: Stripe.Subscription,
): number | null {
	const itemPeriodEnds = subscription.items.data.map(
		(item) => item.current_period_end,
	);
	if (itemPeriodEnds.length === 0) return subscription.cancel_at;
	return Math.max(...itemPeriodEnds);
}
