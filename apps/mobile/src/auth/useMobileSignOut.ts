import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";

import { trackEvent } from "@/lib/analytics";
import { log } from "@/lib/logger";
import { resetUser } from "@/lib/posthog";

export const useMobileSignOut = () => {
	const { signOut } = useAuthActions();
	const router = useRouter();
	const [isSigningOut, setIsSigningOut] = useState(false);

	const handleSignOut = useCallback(async () => {
		if (isSigningOut) return;

		setIsSigningOut(true);
		try {
			await signOut();
			trackEvent("user_signed_out");
			resetUser();
			router.replace("/sign-in");
		} catch (err) {
			log.error("Sign out failed", {
				error: err instanceof Error ? err.message : String(err ?? ""),
			});
			setIsSigningOut(false);
		}
	}, [isSigningOut, router, signOut]);

	return { isSigningOut, signOut: handleSignOut };
};
