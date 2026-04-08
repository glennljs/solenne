import { describe, expect, test } from "vitest";
import {
	normalizeOauthRedirectPath,
	resolveOauthRedirectUrl,
} from "./oauth_redirect";

const siteUrl = "https://app.solenne.life";

describe("normalizeOauthRedirectPath", () => {
	test("accepts relative in-app paths", () => {
		expect(
			normalizeOauthRedirectPath("/settings?gmail=connected", siteUrl),
		).toBe("/settings?gmail=connected");
	});

	test("accepts same-origin absolute urls and normalizes them to paths", () => {
		expect(
			normalizeOauthRedirectPath(
				"https://app.solenne.life/settings?gmail=connected",
				siteUrl,
			),
		).toBe("/settings?gmail=connected");
	});

	test("rejects cross-origin redirects", () => {
		expect(
			normalizeOauthRedirectPath("https://evil.example/phish", siteUrl),
		).toBeUndefined();
	});

	test("rejects non-http redirect schemes", () => {
		expect(
			normalizeOauthRedirectPath("javascript:alert(1)", siteUrl),
		).toBeUndefined();
	});
});

describe("resolveOauthRedirectUrl", () => {
	test("falls back to the default dashboard destination when the redirect is invalid", () => {
		expect(resolveOauthRedirectUrl("https://evil.example/phish", siteUrl)).toBe(
			"https://app.solenne.life/dashboard?gmail=connected",
		);
	});
});
