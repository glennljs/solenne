import type { Href } from "expo-router";

export type AuthCompletionTarget = "/inbox" | "/onboarding";
type InviteRedirectStatus = "accepted" | "expired" | "missing" | "revoked";
type PostAuthTarget = "onboarding";

export type AuthRedirectState = {
	postAuth?: PostAuthTarget;
	invite?: string;
	inviteStatus?: InviteRedirectStatus;
};

export type EmailVerificationRedirectState = AuthRedirectState & {
	code?: string;
	email?: string;
	next: AuthCompletionTarget;
};

export type PasswordResetRedirectState = AuthRedirectState & {
	code?: string;
	email?: string;
};

type SearchParamValue = string | string[] | undefined;

type SearchParams = Record<string, SearchParamValue>;
type HrefParams = Record<string, string>;

const firstString = (value: SearchParamValue) =>
	Array.isArray(value) ? value[0] : value;

const buildHrefParams = (redirectState: AuthRedirectState) => {
	const params: HrefParams = {};

	if (redirectState.postAuth) {
		params.postAuth = redirectState.postAuth;
	}
	if (redirectState.invite) {
		params.invite = redirectState.invite;
	}
	if (redirectState.inviteStatus) {
		params.inviteStatus = redirectState.inviteStatus;
	}

	return params;
};

export const readAuthRedirectState = (
	searchParams: SearchParams,
): AuthRedirectState => {
	const postAuth =
		firstString(searchParams.postAuth) === "onboarding"
			? ("onboarding" as const)
			: undefined;
	const invite = firstString(searchParams.invite);
	const rawInviteStatus = firstString(searchParams.inviteStatus);
	const inviteStatus =
		rawInviteStatus === "accepted" ||
		rawInviteStatus === "expired" ||
		rawInviteStatus === "missing" ||
		rawInviteStatus === "revoked"
			? rawInviteStatus
			: undefined;

	return {
		postAuth,
		invite: typeof invite === "string" ? invite : undefined,
		inviteStatus,
	};
};

export const readEmailVerificationRedirectState = (
	searchParams: SearchParams,
): EmailVerificationRedirectState => {
	const redirectState = readAuthRedirectState(searchParams);
	const code = firstString(searchParams.code);
	const email = firstString(searchParams.email);
	const next =
		firstString(searchParams.next) === "onboarding" ? "/onboarding" : "/inbox";

	return {
		...redirectState,
		code: typeof code === "string" ? code : undefined,
		email: typeof email === "string" ? email : undefined,
		next,
	};
};

export const readPasswordResetRedirectState = (
	searchParams: SearchParams,
): PasswordResetRedirectState => {
	const redirectState = readAuthRedirectState(searchParams);
	const code = firstString(searchParams.code);
	const email = firstString(searchParams.email);
	return {
		...redirectState,
		code: typeof code === "string" ? code : undefined,
		email: typeof email === "string" ? email : undefined,
	};
};

export const buildEmailVerificationRedirectTo = ({
	defaultTo,
	email,
	redirectState,
}: {
	defaultTo: AuthCompletionTarget;
	email: string;
	redirectState: AuthRedirectState;
}) => {
	const searchParams = new URLSearchParams();
	searchParams.set("email", email);
	searchParams.set(
		"next",
		defaultTo === "/onboarding" ? "onboarding" : "inbox",
	);

	if (redirectState.postAuth) {
		searchParams.set("postAuth", redirectState.postAuth);
	}
	if (redirectState.invite) {
		searchParams.set("invite", redirectState.invite);
	}
	if (redirectState.inviteStatus) {
		searchParams.set("inviteStatus", redirectState.inviteStatus);
	}

	return `/verify-email?${searchParams.toString()}`;
};

export const buildPasswordResetRedirectTo = ({
	email,
	redirectState,
}: {
	email: string;
	redirectState: AuthRedirectState;
}) => {
	const searchParams = new URLSearchParams({ email });
	const redirectParams = buildHrefParams(redirectState);
	for (const [key, value] of Object.entries(redirectParams)) {
		searchParams.set(key, value);
	}
	return `/reset-password?${searchParams.toString()}`;
};

export const getAuthCompletionHref = (
	defaultTo: AuthCompletionTarget,
	redirectState: AuthRedirectState,
): Href => {
	if (redirectState.postAuth === "onboarding") {
		return {
			pathname: "/onboarding",
			params: buildHrefParams({
				invite: redirectState.invite,
				inviteStatus: redirectState.inviteStatus,
			}),
		};
	}

	if (defaultTo === "/inbox") {
		return "/inbox";
	}

	return "/onboarding";
};

export const getAlternateAuthHref = (
	pathname: "/sign-in" | "/sign-up",
	redirectState: AuthRedirectState,
): Href => ({
	pathname,
	params: buildHrefParams(redirectState),
});

export const getPasswordResetHref = (
	email: string,
	redirectState: AuthRedirectState,
): Href => ({
	pathname: "/reset-password",
	params: {
		...buildHrefParams(redirectState),
		...(email.trim() ? { email: email.trim() } : {}),
	},
});
