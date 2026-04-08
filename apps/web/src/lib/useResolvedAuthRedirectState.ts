import { useEffect, useMemo } from "react";
import {
	hasAuthRedirectState,
	readAuthRedirectState,
	type AuthRedirectState,
	writeAuthRedirectState,
} from "./authRedirectState";

export const useResolvedAuthRedirectState = (
	searchState: AuthRedirectState,
) => {
	const { postAuth, invite, inviteStatus } = searchState;
	const currentState = useMemo(
		() => ({
			postAuth,
			invite,
			inviteStatus,
		}),
		[postAuth, invite, inviteStatus],
	);
	const storedState = useMemo(
		() => (hasAuthRedirectState(currentState) ? null : readAuthRedirectState()),
		[currentState],
	);

	useEffect(() => {
		if (!hasAuthRedirectState(currentState)) return;
		writeAuthRedirectState(currentState);
	}, [currentState]);

	return hasAuthRedirectState(currentState)
		? currentState
		: (storedState ?? {});
};
