import { describe, expect, test } from "vitest";
import {
	buildEmailVerificationRedirectTo,
	validateEmailVerificationSearch,
} from "./authEmailVerification";

describe("email verification redirects", () => {
	test("builds inbox verification URLs with preserved invite handoff state", () => {
		expect(
			buildEmailVerificationRedirectTo({
				defaultTo: "/inbox",
				email: "parent@example.com",
				redirectState: {
					postAuth: "onboarding",
					invite: "handoff_123",
					inviteStatus: "accepted",
				},
			}),
		).toBe(
			"/verify-email?email=parent%40example.com&next=inbox&postAuth=onboarding&invite=handoff_123&inviteStatus=accepted",
		);
	});

	test("builds onboarding verification URLs without empty optional fields", () => {
		expect(
			buildEmailVerificationRedirectTo({
				defaultTo: "/onboarding",
				email: "parent@example.com",
				redirectState: {},
			}),
		).toBe("/verify-email?email=parent%40example.com&next=onboarding");
	});

	test("validates supported search fields and strips unsupported values", () => {
		expect(
			validateEmailVerificationSearch({
				code: "123456",
				email: "parent@example.com",
				next: "onboarding",
				postAuth: "onboarding",
				invite: "handoff_123",
				inviteStatus: "revoked",
			}),
		).toEqual({
			code: "123456",
			email: "parent@example.com",
			next: "onboarding",
			postAuth: "onboarding",
			invite: "handoff_123",
			inviteStatus: "revoked",
		});

		expect(
			validateEmailVerificationSearch({
				code: 123456,
				email: null,
				next: "settings",
				postAuth: "dashboard",
				inviteStatus: "pending",
			}),
		).toEqual({
			code: undefined,
			email: undefined,
			next: undefined,
		});
	});
});
