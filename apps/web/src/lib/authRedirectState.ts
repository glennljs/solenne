type PostAuthTarget = "onboarding";
export type AuthCompletionTarget = "/inbox" | "/onboarding";
type InviteRedirectStatus = "accepted" | "expired" | "missing" | "revoked";

export type AuthRedirectState = {
	postAuth?: PostAuthTarget;
	invite?: string;
	inviteStatus?: InviteRedirectStatus;
};

type AuthCompletionSearch = {
	step?: undefined;
	tab?: undefined;
	invite?: string;
	inviteStatus?: InviteRedirectStatus;
};

type AuthCompletionLocation = {
	to: AuthCompletionTarget;
	search?: AuthCompletionSearch;
};

const EMPTY_AUTH_REDIRECT_STATE: AuthRedirectState = {};

const AUTH_REDIRECT_STATE_KEY = "solenne.authRedirectState";

function normalizeAuthRedirectState(value: unknown): AuthRedirectState | null {
	if (!value || typeof value !== "object") return null;

	const candidate = value as Record<string, unknown>;
	const postAuth =
		candidate.postAuth === "onboarding" ? ("onboarding" as const) : undefined;
	const invite =
		typeof candidate.invite === "string" ? candidate.invite : undefined;
	const inviteStatus =
		candidate.inviteStatus === "accepted" ||
		candidate.inviteStatus === "expired" ||
		candidate.inviteStatus === "missing" ||
		candidate.inviteStatus === "revoked"
			? candidate.inviteStatus
			: undefined;

	if (!postAuth && !invite && !inviteStatus) return null;

	return { postAuth, invite, inviteStatus };
}

export function hasAuthRedirectState(
	state: AuthRedirectState | null | undefined,
): state is AuthRedirectState {
	return Boolean(state?.postAuth || state?.invite || state?.inviteStatus);
}

export function validateAuthRedirectSearch(
	search: Record<string, unknown>,
): AuthRedirectState {
	return normalizeAuthRedirectState(search) ?? EMPTY_AUTH_REDIRECT_STATE;
}

export function getAuthCompletionRedirect(
	defaultTo: AuthCompletionTarget,
	state: AuthRedirectState,
) {
	return {
		...getAuthCompletionLocation(defaultTo, state),
		replace: true,
	};
}

export function buildAuthCompletionRedirectTo(
	defaultTo: AuthCompletionTarget,
	state: AuthRedirectState,
) {
	const redirect = getAuthCompletionLocation(defaultTo, state);
	const searchParams = new URLSearchParams();

	if (redirect.search?.invite) {
		searchParams.set("invite", redirect.search.invite);
	}
	if (redirect.search?.inviteStatus) {
		searchParams.set("inviteStatus", redirect.search.inviteStatus);
	}

	const queryString = searchParams.toString();
	return queryString.length > 0
		? `${redirect.to}?${queryString}`
		: redirect.to;
}

function getAuthCompletionLocation(
	defaultTo: AuthCompletionTarget,
	state: AuthRedirectState,
): AuthCompletionLocation {
	if (state.postAuth === "onboarding") {
		return {
			to: "/onboarding",
			search: {
				step: undefined,
				tab: undefined,
				invite: state.invite,
				inviteStatus: state.inviteStatus,
			},
		};
	}

	if (defaultTo === "/inbox") {
		return {
			to: defaultTo,
		};
	}

	return {
		to: defaultTo,
		search: {
			step: undefined,
			tab: undefined,
			invite: undefined,
			inviteStatus: undefined,
		},
	};
}

export function readAuthRedirectState(): AuthRedirectState | null {
	if (typeof window === "undefined") return null;

	const rawState = window.sessionStorage.getItem(AUTH_REDIRECT_STATE_KEY);
	if (!rawState) return null;

	try {
		return normalizeAuthRedirectState(JSON.parse(rawState));
	} catch {
		window.sessionStorage.removeItem(AUTH_REDIRECT_STATE_KEY);
		return null;
	}
}

export function writeAuthRedirectState(state: AuthRedirectState): void {
	if (typeof window === "undefined") return;
	if (!hasAuthRedirectState(state)) {
		window.sessionStorage.removeItem(AUTH_REDIRECT_STATE_KEY);
		return;
	}

	window.sessionStorage.setItem(AUTH_REDIRECT_STATE_KEY, JSON.stringify(state));
}

export function clearAuthRedirectState(): void {
	if (typeof window === "undefined") return;
	window.sessionStorage.removeItem(AUTH_REDIRECT_STATE_KEY);
}
