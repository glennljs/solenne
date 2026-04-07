import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { useEffect } from "react";
import { LoadingScreen } from "../components/LoadingScreen";
import { writeAuthRedirectState } from "../lib/authRedirectState";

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
	const authSearch = new URLSearchParams();

	if (isOnboarding) {
		authSearch.set("postAuth", "onboarding");
		if (token) {
			authSearch.set("token", token);
		}
	}

	const authHref =
		authSearch.size > 0 ? `/sign-up?${authSearch.toString()}` : "/sign-in";

	useEffect(() => {
		if (isLoading || isAuthenticated) return;
		writeAuthRedirectState({
			postAuth: isOnboarding ? "onboarding" : undefined,
			token,
		});

		void navigate({
			href: authHref,
			replace: true,
		});
	}, [authHref, isAuthenticated, isLoading, isOnboarding, navigate, token]);

	if (isLoading || !isAuthenticated) return <LoadingScreen />;
	return <Outlet />;
}
