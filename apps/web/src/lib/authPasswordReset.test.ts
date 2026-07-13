import { describe, expect, test } from "vitest";
import {
	buildPasswordResetRedirectTo,
	validatePasswordResetSearch,
} from "./authPasswordReset";

describe("password reset redirect state", () => {
	test("preserves email and invite-aware completion state", () => {
		expect(
			buildPasswordResetRedirectTo({
				email: "parent@example.com",
				redirectState: {
					postAuth: "onboarding",
					invite: "handoff_123",
					inviteStatus: "accepted",
				},
			}),
		).toBe(
			"/reset-password?email=parent%40example.com&postAuth=onboarding&invite=handoff_123&inviteStatus=accepted",
		);
	});

	test("accepts only validated reset search fields", () => {
		expect(
			validatePasswordResetSearch({
				email: "parent@example.com",
				code: "123456",
				postAuth: "unsafe",
				inviteStatus: "unknown",
			}),
		).toEqual({
			email: "parent@example.com",
			code: "123456",
			postAuth: undefined,
			invite: undefined,
			inviteStatus: undefined,
		});
	});
});
