type PostAuthTarget = "onboarding";
type AuthCompletionTarget = "/dashboard" | "/onboarding";

export type AuthRedirectState = {
	postAuth?: PostAuthTarget;
	token?: string;
};

const EMPTY_AUTH_REDIRECT_STATE: AuthRedirectState = {};

const AUTH_REDIRECT_STATE_KEY = "solenne.authRedirectState";

function normalizeAuthRedirectState(value: unknown): AuthRedirectState | null {
	if (!value || typeof value !== "object") return null;

	const candidate = value as Record<string, unknown>;
	const postAuth =
		candidate.postAuth === "onboarding" ? ("onboarding" as const) : undefined;
	const token =
		typeof candidate.token === "string" ? candidate.token : undefined;

	if (!postAuth && !token) return null;

	return { postAuth, token };
}

export function hasAuthRedirectState(
	state: AuthRedirectState | null | undefined,
): state is AuthRedirectState {
	return Boolean(state?.postAuth || state?.token);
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
	if (state.postAuth === "onboarding") {
		return {
			to: "/onboarding" as const,
			search: {
				step: undefined,
				token: state.token,
			},
			replace: true,
		};
	}

	if (defaultTo === "/dashboard") {
		return {
			to: defaultTo,
			search: {
				gmail: undefined,
				reason: undefined,
			},
			replace: true,
		};
	}

	return {
		to: defaultTo,
		search: {
			step: undefined,
			token: undefined,
		},
		replace: true,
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
