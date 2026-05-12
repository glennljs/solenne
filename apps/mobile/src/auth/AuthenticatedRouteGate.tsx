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
	const currentHousehold = useQuery(
		api.households.getCurrentHousehold,
		isAuthenticated ? {} : "skip",
	);

	if (isLoading || (isAuthenticated && currentHousehold === undefined)) {
		return (
			<FullScreenStatus title="Loading Solenne" body="Checking your session." />
		);
	}

	if (!isAuthenticated) {
		return <Redirect href="/sign-in" />;
	}

	if (currentHousehold === null) {
		return <Redirect href="/onboarding" />;
	}

	return children;
};
