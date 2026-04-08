import { useAuthActions } from "@convex-dev/auth/react";
import { useNavigate } from "@tanstack/react-router";
import { trackEvent } from "./analytics";
import { log } from "./logger";
import { resetUser } from "./posthog";

export function useSignOut() {
	const { signOut } = useAuthActions();
	const navigate = useNavigate();

	return async () => {
		try {
			await signOut();
			trackEvent("user_signed_out");
			resetUser();
			await navigate({
				to: "/sign-in",
				search: {
					postAuth: undefined,
					invite: undefined,
					inviteStatus: undefined,
				},
			});
		} catch (err) {
			log.error("Sign out failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		}
	};
}
