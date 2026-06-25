import type Stripe from "stripe";
import { describe, expect, test } from "vitest";
import { getSubscriptionPeriodEnd } from "./lib/stripe_billing";

describe("Stripe billing helpers", () => {
	test("uses the latest subscription-item period end", () => {
		const subscription = {
			cancel_at: null,
			items: {
				data: [
					{ current_period_end: 1_800_000_000 },
					{ current_period_end: 1_900_000_000 },
				],
			},
		} as Stripe.Subscription;

		expect(getSubscriptionPeriodEnd(subscription)).toBe(1_900_000_000);
	});

	test("falls back to cancel_at when the subscription has no items", () => {
		const subscription = {
			cancel_at: 1_900_000_000,
			items: { data: [] },
		} as unknown as Stripe.Subscription;

		expect(getSubscriptionPeriodEnd(subscription)).toBe(1_900_000_000);
	});
});
