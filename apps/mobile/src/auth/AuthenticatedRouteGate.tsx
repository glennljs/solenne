import { useConvexAuth, useQuery } from "convex/react";
import { Redirect } from "expo-router";
import type { ReactNode } from "react";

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
