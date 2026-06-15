import { describe, expect, test } from "vitest";
import {
	buildAppVersionPolicyResponse,
	normalizeAppVersionPlatform,
} from "./app_version_policy";

describe("app version policy", () => {
	test("defaults to no update required", () => {
		const policy = buildAppVersionPolicyResponse({
			platform: "ios",
			appVersion: "1.1.0",
			buildNumber: "31",
			env: {},
		});

		expect(policy.update).toEqual({
			required: false,
			message: "",
			storeUrl: null,
		});
	});

	test("requires update when version is below the shared minimum", () => {
		const policy = buildAppVersionPolicyResponse({
			platform: "ios",
			appVersion: "1.0.9",
			buildNumber: "31",
			env: {
				SOLENNE_MIN_SUPPORTED_VERSION: "1.1.0",
				SOLENNE_IOS_APP_STORE_URL: "https://apps.apple.com/app/solenne/id1",
			},
		});

		expect(policy.update.required).toBe(true);
		expect(policy.update.storeUrl).toBe(
			"https://apps.apple.com/app/solenne/id1",
		);
	});

	test("allows equal minimum versions", () => {
		const policy = buildAppVersionPolicyResponse({
			platform: "android",
			appVersion: "1.1.0",
			buildNumber: "1",
			env: {
				SOLENNE_MIN_SUPPORTED_VERSION: "1.1.0",
			},
		});

		expect(policy.update.required).toBe(false);
	});

	test("compares dotted app versions numerically", () => {
		const policy = buildAppVersionPolicyResponse({
			platform: "ios",
			appVersion: "1.9.0",
			buildNumber: "40",
			env: {
				SOLENNE_MIN_SUPPORTED_VERSION: "1.10.0",
			},
		});

		expect(policy.update.required).toBe(true);
	});

	test("fails open for unparsable client versions", () => {
		const policy = buildAppVersionPolicyResponse({
			platform: "ios",
			appVersion: "dev",
			buildNumber: "local",
			env: {
				SOLENNE_MIN_SUPPORTED_VERSION: "1.0.0",
			},
		});

		expect(policy.update.required).toBe(false);
	});

	test("normalizes unknown platforms", () => {
		expect(normalizeAppVersionPlatform("ios")).toBe("ios");
		expect(normalizeAppVersionPlatform("ANDROID")).toBe("android");
		expect(normalizeAppVersionPlatform("web")).toBe("unknown");
		expect(normalizeAppVersionPlatform(null)).toBe("unknown");
	});
});
