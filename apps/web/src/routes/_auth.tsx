import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { useEffect } from "react";
import { LoadingScreen } from "../components/LoadingScreen";

export const Route = createFileRoute("/_auth")({
	component: AuthLayout,
});

function AuthLayout() {
	const { isLoading, isAuthenticated } = useConvexAuth();
	const navigate = useNavigate();

	const currentPath =
		typeof window !== "undefined" ? window.location.pathname : "";
	const isOnboarding = currentPath === "/onboarding";
	const token = isOnboarding
		? (new URLSearchParams(window.location.search).get("token") ?? undefined)
		: undefined;

	useEffect(() => {
		if (isLoading || isAuthenticated) return;
		void navigate({
			to: isOnboarding ? "/sign-up" : "/sign-in",
			search: {
				postAuth: isOnboarding ? "onboarding" : undefined,
				token,
			},
			replace: true,
		});
	}, [isAuthenticated, isLoading, isOnboarding, navigate, token]);

	if (isLoading || !isAuthenticated) return <LoadingScreen />;
	return <Outlet />;
}
