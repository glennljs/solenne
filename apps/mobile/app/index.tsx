import { useConvexAuth, useQuery } from "convex/react";
import { Redirect } from "expo-router";

import { api } from "@/convex/api";
import { FullScreenStatus } from "@/navigation/FullScreenStatus";

export default function IndexRoute() {
	const { isAuthenticated, isLoading } = useConvexAuth();
	// Resolve onboarding here too (same query + args as AuthenticatedRouteGate) so
	// we can route straight to the final destination. By the time we redirect, the
	// gate reads this from the Convex cache and never shows its own loader — no
	// second "Getting things ready" screen. The held native splash covers this
	// loader on a cold start, so it isn't visible.
	const onboarding = useQuery(
		api.onboarding.getMobileOnboardingState,
		isAuthenticated ? {} : "skip",
	);

	if (isLoading || (isAuthenticated && onboarding === undefined)) {
		return <FullScreenStatus message="Getting things ready" />;
	}

	if (!isAuthenticated) {
		return <Redirect href="/sign-in" />;
	}

	if (onboarding && onboarding.step !== "complete") {
		return <Redirect href="/onboarding" />;
	}

	return <Redirect href="/inbox" />;
}
