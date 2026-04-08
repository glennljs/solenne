import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { LoadingScreen } from "../components/LoadingScreen";

export const Route = createFileRoute("/")({
	component: IndexRedirect,
});

function IndexRedirect() {
	const { isLoading, isAuthenticated } = useConvexAuth();
	if (isLoading) return <LoadingScreen />;
	if (isAuthenticated) {
		return (
			<Navigate
				to="/dashboard"
				search={{
					gmail: undefined,
					reason: undefined,
				}}
				replace
			/>
		);
	}
	return (
		<Navigate
			to="/sign-in"
			search={{
				postAuth: undefined,
				invite: undefined,
				inviteStatus: undefined,
			}}
			replace
		/>
	);
}
