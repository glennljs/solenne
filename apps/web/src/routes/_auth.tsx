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
	const searchParams =
		typeof window !== "undefined"
			? new URLSearchParams(window.location.search)
			: null;
	const invite = isOnboarding
		? (searchParams?.get("invite") ?? undefined)
		: undefined;
	const inviteStatus = isOnboarding
		? ((searchParams?.get("inviteStatus") ?? undefined) as
				| "accepted"
				| "expired"
				| "missing"
				| "revoked"
				| undefined)
		: undefined;

	useEffect(() => {
		if (isLoading || isAuthenticated) return;
		void navigate({
			to: isOnboarding ? "/sign-up" : "/sign-in",
			search: {
				postAuth: isOnboarding ? "onboarding" : undefined,
				invite,
				inviteStatus,
			},
			replace: true,
		});
	}, [
		invite,
		inviteStatus,
		isAuthenticated,
		isLoading,
		isOnboarding,
		navigate,
	]);

	if (isLoading || !isAuthenticated) return <LoadingScreen />;
	return <Outlet />;
}
