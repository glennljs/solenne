import { describe, expect, test } from "vitest";
import {
	getGoogleAuthErrorMessage,
	getSignInErrorMessage,
	getSignUpErrorMessage,
} from "./authErrors";

describe("auth error messages", () => {
	test("maps Google sign-in setup and redirect failures to user-facing copy", () => {
		expect(
			getGoogleAuthErrorMessage(
				new Error("Provider `google` is not configured"),
			),
		).toBe("Google sign-in isn't configured yet.");
		expect(getGoogleAuthErrorMessage(new Error("Invalid `redirectTo`"))).toBe(
			"We couldn't complete Google sign-in from this page.",
		);
		expect(getGoogleAuthErrorMessage(new Error("OAuthAccountNotLinked"))).toBe(
			"That Google account couldn't be linked automatically. Sign in with email instead.",
		);
	});

	test("maps password sign-in failures without exposing backend details", () => {
		expect(getSignInErrorMessage(new Error("TooManyFailedAttempts"))).toBe(
			"Too many attempts. Please wait a few minutes and try again.",
		);
		expect(getSignInErrorMessage(new Error("InvalidSecret"))).toBe(
			"Incorrect email or password.",
		);
		expect(getSignInErrorMessage(new Error("Account unavailable"))).toBe(
			"Incorrect email or password.",
		);
	});

	test("maps password sign-up failures without exposing backend details", () => {
		expect(getSignUpErrorMessage(new Error("Account already exists"))).toBe(
			"An account with this email already exists. Sign in instead.",
		);
		expect(
			getSignUpErrorMessage(
				new Error("Email already uses Google or SSO sign-in"),
			),
		).toBe(
			"This email is already registered with Google or SSO. Use that sign-in method instead.",
		);
		expect(getSignUpErrorMessage(new Error("Invalid password"))).toBe(
			"Use a password with at least 8 characters.",
		);
	});

	test("falls back to generic copy for unknown errors", () => {
		expect(getGoogleAuthErrorMessage(undefined)).toBe(
			"We couldn't start Google sign-in right now. Please try again.",
		);
		expect(getSignInErrorMessage("network down")).toBe(
			"We couldn't sign you in right now. Please try again.",
		);
		expect(getSignUpErrorMessage(null)).toBe(
			"We couldn't create your account right now. Please try again.",
		);
	});
});
