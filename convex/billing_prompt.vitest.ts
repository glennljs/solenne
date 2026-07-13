import {
	BILLING_WRITE_REQUIRED_CODE,
	getBillingPrompt,
	getBillingWriteBlockReasonFromError,
} from "@solenne/constants";
import { describe, expect, test } from "vitest";

describe("billing write prompts", () => {
	test("gives owners distinct trial and subscription actions", () => {
		expect(getBillingPrompt("trial_not_started", true)).toMatchObject({
			title: "Start your free trial",
			ctaLabel: "Start free trial",
		});
		expect(getBillingPrompt("trial_ended", true)).toMatchObject({
			title: "Your free trial has ended",
			ctaLabel: "Subscribe",
		});
		expect(getBillingPrompt("subscription_inactive", true)).toMatchObject({
			ctaLabel: "Resubscribe",
		});
	});

	test("directs non-owners to a household owner without a checkout action", () => {
		const prompt = getBillingPrompt("trial_ended", false);
		expect(prompt.message).toContain("Ask a household owner");
		expect(prompt.ctaLabel).toBeUndefined();
	});

	test("reads object and serialized Convex billing errors", () => {
		expect(
			getBillingWriteBlockReasonFromError({
				data: {
					code: BILLING_WRITE_REQUIRED_CODE,
					reason: "trial_ended",
				},
			}),
		).toBe("trial_ended");
		expect(
			getBillingWriteBlockReasonFromError({
				data: JSON.stringify({
					code: BILLING_WRITE_REQUIRED_CODE,
					reason: "trial_not_started",
				}),
			}),
		).toBe("trial_not_started");
		expect(getBillingWriteBlockReasonFromError(new Error("other"))).toBeNull();
	});
});
