import { useConvexAuth } from "convex/react";
import { Redirect } from "expo-router";

import { FullScreenStatus } from "@/navigation/FullScreenStatus";

export default function IndexRoute() {
	const { isAuthenticated, isLoading } = useConvexAuth();

	if (isLoading) {
		return (
			<FullScreenStatus title="Loading Solenne" body="Checking your session." />
		);
	}

	return <Redirect href={isAuthenticated ? "/inbox" : "/sign-in"} />;
}
