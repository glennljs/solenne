import { useNavigate } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { useEffect, useState } from "react";

type AuthRedirectTarget = "/dashboard" | "/onboarding";

export const useAuthCompletionRedirect = (to: AuthRedirectTarget) => {
	const navigate = useNavigate();
	const { isAuthenticated } = useConvexAuth();
	const [isWaitingForRedirect, setIsWaitingForRedirect] = useState(false);

	useEffect(() => {
		if (!isAuthenticated) return;
		if (to === "/dashboard") {
			void navigate({
				to,
				search: {
					gmail: undefined,
					reason: undefined,
				},
				replace: true,
			});
			return;
		}
		void navigate({
			to,
			search: {
				token: undefined,
			},
			replace: true,
		});
	}, [isAuthenticated, navigate, to]);

	return {
		isWaitingForRedirect,
		beginRedirectWait: () => setIsWaitingForRedirect(true),
		cancelRedirectWait: () => setIsWaitingForRedirect(false),
	};
};
