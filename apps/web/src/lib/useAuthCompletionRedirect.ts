import { useNavigate } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { useEffect, useState } from "react";
import {
	clearAuthRedirectState,
	type AuthRedirectState,
	getAuthCompletionRedirect,
} from "./authRedirectState";

type AuthRedirectTarget = "/dashboard" | "/onboarding";

type UseAuthCompletionRedirectOptions = {
	defaultTo: AuthRedirectTarget;
	redirectState: AuthRedirectState;
};

export const useAuthCompletionRedirect = ({
	defaultTo,
	redirectState,
}: UseAuthCompletionRedirectOptions) => {
	const navigate = useNavigate();
	const { isAuthenticated } = useConvexAuth();
	const [isWaitingForRedirect, setIsWaitingForRedirect] = useState(false);

	useEffect(() => {
		if (!isAuthenticated) return;
		clearAuthRedirectState();
		void navigate(getAuthCompletionRedirect(defaultTo, redirectState));
	}, [defaultTo, isAuthenticated, navigate, redirectState]);

	return {
		isWaitingForRedirect,
		beginRedirectWait: () => setIsWaitingForRedirect(true),
		cancelRedirectWait: () => setIsWaitingForRedirect(false),
	};
};
