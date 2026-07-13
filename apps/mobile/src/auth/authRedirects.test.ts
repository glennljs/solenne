import {
	buildEmailVerificationRedirectTo,
	buildPasswordResetRedirectTo,
	getAlternateAuthHref,
	getAuthCompletionHref,
	readAuthRedirectState,
	readEmailVerificationRedirectState,
	readPasswordResetRedirectState,
} from "./authRedirects";

describe("mobile auth redirect state", () => {
	test("reads invite handoff state while ignoring unsupported redirect values", () => {
		expect(
			readAuthRedirectState({
				postAuth: ["onboarding", "ignored"],
				invite: "handoff_123",
				inviteStatus: "accepted",
			}),
		).toEqual({
			postAuth: "onboarding",
			invite: "handoff_123",
			inviteStatus: "accepted",
		});

		expect(
			readAuthRedirectState({
				postAuth: "inbox",
				invite: ["handoff_456"],
				inviteStatus: "unknown",
			}),
		).toEqual({
			postAuth: undefined,
			invite: "handoff_456",
			inviteStatus: undefined,
		});
	});

	test("preserves invite handoff state between sign-in and sign-up", () => {
		expect(
			getAlternateAuthHref("/sign-up", {
				postAuth: "onboarding",
				invite: "handoff_123",
			}),
		).toEqual({
			pathname: "/sign-up",
			params: {
				postAuth: "onboarding",
				invite: "handoff_123",
			},
		});
	});

	test("sends invite completions to onboarding without leaking raw tokens", () => {
		expect(
			getAuthCompletionHref("/inbox", {
				postAuth: "onboarding",
				invite: "handoff_123",
				inviteStatus: "accepted",
			}),
		).toEqual({
			pathname: "/onboarding",
			params: {
				invite: "handoff_123",
				inviteStatus: "accepted",
			},
		});
	});

	test("keeps email verification redirects invite-aware", () => {
		const redirectTo = buildEmailVerificationRedirectTo({
			defaultTo: "/onboarding",
			email: "parent@example.com",
			redirectState: {
				postAuth: "onboarding",
				invite: "handoff_123",
				inviteStatus: "accepted",
			},
		});

		expect(redirectTo).toBe(
			"/verify-email?email=parent%40example.com&next=onboarding&postAuth=onboarding&invite=handoff_123&inviteStatus=accepted",
		);
		expect(redirectTo).not.toContain("token=");
	});

	test("reads email verification code and defaults completion to inbox", () => {
		expect(
			readEmailVerificationRedirectState({
				code: "123456",
				email: "parent@example.com",
				next: "calendar",
			}),
		).toEqual({
			code: "123456",
			email: "parent@example.com",
			next: "/inbox",
			postAuth: undefined,
			invite: undefined,
			inviteStatus: undefined,
		});
	});

	test("keeps password reset links and parsed codes invite-aware", () => {
		const redirectState = {
			postAuth: "onboarding" as const,
			invite: "handoff_123",
			inviteStatus: "accepted" as const,
		};
		expect(
			buildPasswordResetRedirectTo({
				email: "parent@example.com",
				redirectState,
			}),
		).toBe(
			"/reset-password?email=parent%40example.com&postAuth=onboarding&invite=handoff_123&inviteStatus=accepted",
		);
		expect(
			readPasswordResetRedirectState({
				email: "parent@example.com",
				code: "123456",
				...redirectState,
			}),
		).toEqual({
			email: "parent@example.com",
			code: "123456",
			...redirectState,
		});
	});
});
