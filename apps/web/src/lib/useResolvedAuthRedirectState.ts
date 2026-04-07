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
	const { postAuth, token } = searchState;
	const currentState = useMemo(
		() => ({
			postAuth,
			token,
		}),
		[postAuth, token],
	);
	const storedState = useMemo(
		() => (hasAuthRedirectState(currentState) ? null : readAuthRedirectState()),
		[currentState],
	);

	useEffect(() => {
		if (!hasAuthRedirectState(currentState)) return;
		writeAuthRedirectState(currentState);
	}, [currentState]);

	return hasAuthRedirectState(currentState) ? currentState : (storedState ?? {});
};
