import {
	type AuthRedirectState,
	validateAuthRedirectSearch,
} from "./authRedirectState";

export type PasswordResetSearch = AuthRedirectState & {
	code?: string;
	email?: string;
};

export const validatePasswordResetSearch = (
	search: Record<string, unknown>,
): PasswordResetSearch => ({
	...validateAuthRedirectSearch(search),
	code: typeof search.code === "string" ? search.code : undefined,
	email: typeof search.email === "string" ? search.email : undefined,
});

export const buildPasswordResetRedirectTo = ({
	email,
	redirectState,
}: {
	email: string;
	redirectState: AuthRedirectState;
}) => {
	const searchParams = new URLSearchParams({ email });
	if (redirectState.postAuth) {
		searchParams.set("postAuth", redirectState.postAuth);
	}
	if (redirectState.invite) {
		searchParams.set("invite", redirectState.invite);
	}
	if (redirectState.inviteStatus) {
		searchParams.set("inviteStatus", redirectState.inviteStatus);
	}
	return `/reset-password?${searchParams.toString()}`;
};
