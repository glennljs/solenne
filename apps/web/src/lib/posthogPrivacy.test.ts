import { describe, expect, test } from "vitest";
import { sanitizePostHogCapture } from "./posthogPrivacy";

const capture = (properties: Record<string, unknown>) => ({
	uuid: "test",
	event: "$pageview",
	properties,
});

describe("sanitizePostHogCapture", () => {
	test("removes sensitive auth query strings from URLs and custom paths", () => {
		const result = sanitizePostHogCapture(
			capture({
				$current_url:
					"https://app.solenne.life/reset-password?email=parent%40example.com&code=123456",
				$referrer:
					"https://app.solenne.life/verify-email?invite=handoff-secret",
				path: "/accept-invite?invite=handoff-secret",
			}),
		);

		expect(result?.properties).toMatchObject({
			$current_url: "https://app.solenne.life/reset-password",
			$referrer: "https://app.solenne.life/verify-email",
			path: "/accept-invite",
		});
	});

	test("preserves non-auth URLs", () => {
		const result = sanitizePostHogCapture(
			capture({ $current_url: "https://app.solenne.life/inbox?filter=mine" }),
		);
		expect(result?.properties.$current_url).toBe(
			"https://app.solenne.life/inbox?filter=mine",
		);
	});
});
