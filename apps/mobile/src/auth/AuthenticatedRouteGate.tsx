import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { Redirect } from "expo-router";
import { type ReactNode, useEffect } from "react";

import { api } from "@/convex/api";
import { FullScreenStatus } from "@/navigation/FullScreenStatus";

type AuthenticatedRouteGateProps = {
	children: ReactNode;
};

export const AuthenticatedRouteGate = ({
	children,
}: AuthenticatedRouteGateProps) => {
	const { isAuthenticated, isLoading } = useConvexAuth();
	const onboarding = useQuery(
		api.onboarding.getMobileOnboardingState,
		isAuthenticated ? {} : "skip",
	);
	const markMobileOnboardingComplete = useMutation(
		api.users.markMobileOnboardingComplete,
	);

	// Latch mobile onboarding as finished the first time it resolves to
	// "complete", by any path (entitled owner, joiner, or a skipper). The mutation
	// is idempotent and one-way; once set, getMobileOnboardingState stops
	// consulting billing for the paywall step, so a later subscription lapse can't
	// pull the user back in.
	useEffect(() => {
		if (onboarding?.step === "complete") {
			void markMobileOnboardingComplete({});
		}
	}, [onboarding?.step, markMobileOnboardingComplete]);

	if (isLoading || (isAuthenticated && onboarding === undefined)) {
		return <FullScreenStatus message="Getting things ready" />;
	}

	if (!isAuthenticated) {
		return <Redirect href="/sign-in" />;
	}

	if (onboarding && onboarding.step !== "complete") {
		return <Redirect href="/onboarding" />;
	}

	return children;
};
