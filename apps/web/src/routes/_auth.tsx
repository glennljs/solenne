import { Navigate, Outlet, createFileRoute } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { LoadingScreen } from "../components/LoadingScreen";

export const Route = createFileRoute("/_auth")({
	component: AuthLayout,
});

function AuthLayout() {
	const { isLoading, isAuthenticated } = useConvexAuth();
	if (isLoading) return <LoadingScreen />;
	if (!isAuthenticated) return <Navigate to="/sign-in" replace />;
	return <Outlet />;
}
