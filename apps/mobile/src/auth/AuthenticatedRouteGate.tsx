import type { api as generatedApi } from "@convex/_generated/api";
import { anyApi } from "convex/server";
import { Redirect } from "expo-router";
import { useConvexAuth, useQuery } from "convex/react";
import type { ReactNode } from "react";

import { FullScreenStatus } from "@/navigation/FullScreenStatus";

const api = anyApi as unknown as typeof generatedApi;

type AuthenticatedRouteGateProps = {
	children: ReactNode;
};

export const AuthenticatedRouteGate = ({
	children
}: AuthenticatedRouteGateProps) => {
	const { isAuthenticated, isLoading } = useConvexAuth();
	const currentHousehold = useQuery(
		api.households.getCurrentHousehold,
		isAuthenticated ? {} : "skip"
	);

	if (isLoading || (isAuthenticated && currentHousehold === undefined)) {
		return <FullScreenStatus title="Loading Solenne" body="Checking your session." />;
	}

	if (!isAuthenticated) {
		return <Redirect href="/sign-in" />;
	}

	if (currentHousehold === null) {
		return <Redirect href="/onboarding" />;
	}

	return children;
};
