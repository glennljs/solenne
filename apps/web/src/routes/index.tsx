import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { LoadingScreen } from "../components/LoadingScreen";

export const Route = createFileRoute("/")({
	component: IndexRedirect,
});

function IndexRedirect() {
	const { isLoading, isAuthenticated } = useConvexAuth();
	if (isLoading) return <LoadingScreen />;
	return <Navigate to={isAuthenticated ? "/dashboard" : "/sign-in"} replace />;
}
