import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";

export const useMobileSignOut = () => {
	const { signOut } = useAuthActions();
	const router = useRouter();
	const [isSigningOut, setIsSigningOut] = useState(false);

	const handleSignOut = useCallback(async () => {
		if (isSigningOut) return;

		setIsSigningOut(true);
		try {
			await signOut();
			router.replace("/sign-in");
		} catch (err) {
			console.warn("Sign out failed", {
				error: err instanceof Error ? err.message : String(err ?? "")
			});
			setIsSigningOut(false);
		}
	}, [isSigningOut, router, signOut]);

	return { isSigningOut, signOut: handleSignOut };
};
