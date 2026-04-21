import {
	type AuthCompletionTarget,
	type AuthRedirectState,
	validateAuthRedirectSearch,
} from "./authRedirectState";

export type EmailVerificationSearch = AuthRedirectState & {
	code?: string;
	email?: string;
	next?: "inbox" | "onboarding";
};

export function buildEmailVerificationRedirectTo(args: {
	defaultTo: AuthCompletionTarget;
	email: string;
	redirectState: AuthRedirectState;
}) {
	const searchParams = new URLSearchParams();
	searchParams.set("email", args.email);
	searchParams.set(
		"next",
		args.defaultTo === "/onboarding" ? "onboarding" : "inbox",
	);

	if (args.redirectState.postAuth) {
		searchParams.set("postAuth", args.redirectState.postAuth);
	}
	if (args.redirectState.invite) {
		searchParams.set("invite", args.redirectState.invite);
	}
	if (args.redirectState.inviteStatus) {
		searchParams.set("inviteStatus", args.redirectState.inviteStatus);
	}

	return `/verify-email?${searchParams.toString()}`;
}

export function validateEmailVerificationSearch(
	search: Record<string, unknown>,
): EmailVerificationSearch {
	return {
		...validateAuthRedirectSearch(search),
		code: typeof search.code === "string" ? search.code : undefined,
		email: typeof search.email === "string" ? search.email : undefined,
		next:
			search.next === "inbox" || search.next === "onboarding"
				? search.next
				: undefined,
	};
}
