import { describe, expect, test } from "vitest";
import { parseRevenueCatWebhook } from "./revenuecat_http";

describe("RevenueCat webhook parsing", () => {
	test("extracts lifecycle alert fields", () => {
		expect(
			parseRevenueCatWebhook({
				event: {
					id: "evt_trial",
					type: "INITIAL_PURCHASE",
					app_user_id: "users:one",
					period_type: "trial",
					is_trial_conversion: false,
					product_id: "household_monthly",
					store: "APP_STORE",
					environment: "production",
					expiration_at_ms: 1_800_000_000_000,
				},
			}),
		).toEqual({
			eventId: "evt_trial",
			type: "INITIAL_PURCHASE",
			appUserId: "users:one",
			periodType: "TRIAL",
			isTrialConversion: false,
			productId: "household_monthly",
			store: "APP_STORE",
			environment: "PRODUCTION",
			cancelReason: undefined,
			expirationAt: 1_800_000_000_000,
		});
	});

	test("rejects payloads without an event id and type", () => {
		expect(parseRevenueCatWebhook({ event: { type: "RENEWAL" } })).toBeNull();
	});
});
