import { useNavigate } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { useEffect, useState } from "react";
import {
	clearAuthRedirectState,
	type AuthRedirectState,
} from "./authRedirectState";

type AuthRedirectTarget = "/dashboard" | "/onboarding";

type UseAuthCompletionRedirectOptions = AuthRedirectState & {
	defaultTo: AuthRedirectTarget;
};

export const useAuthCompletionRedirect = ({
	defaultTo,
	postAuth,
	token,
}: UseAuthCompletionRedirectOptions) => {
	const navigate = useNavigate();
	const { isAuthenticated } = useConvexAuth();
	const [isWaitingForRedirect, setIsWaitingForRedirect] = useState(false);

	useEffect(() => {
		if (!isAuthenticated) return;
		clearAuthRedirectState();

		if (postAuth === "onboarding") {
			void navigate({
				to: "/onboarding",
				search: {
					step: undefined,
					token,
				},
				replace: true,
			});
			return;
		}
		if (defaultTo === "/dashboard") {
			void navigate({
				to: defaultTo,
				search: {
					gmail: undefined,
					reason: undefined,
				},
				replace: true,
			});
			return;
		}
		void navigate({
			to: defaultTo,
			search: {
				step: undefined,
				token: undefined,
			},
			replace: true,
		});
	}, [defaultTo, isAuthenticated, navigate, postAuth, token]);

	return {
		isWaitingForRedirect,
		beginRedirectWait: () => setIsWaitingForRedirect(true),
		cancelRedirectWait: () => setIsWaitingForRedirect(false),
	};
};
