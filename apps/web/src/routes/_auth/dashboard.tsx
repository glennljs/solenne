import { api } from "@convex/_generated/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { Navigate, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { DashboardHeader } from "../../components/routes/dashboard/DashboardHeader";
import { LoadingScreen } from "../../components/LoadingScreen";
import { trackEvent } from "../../lib/analytics";
import { log } from "../../lib/logger";
import { resetUser } from "../../lib/posthog";

export const Route = createFileRoute("/_auth/dashboard")({
	component: DashboardPage,
});

function DashboardPage() {
	const household = useQuery(api.households.getCurrentHousehold);
	const { signOut } = useAuthActions();
	const navigate = useNavigate();

	if (household === undefined) return <LoadingScreen />;
	if (household === null) return <Navigate to="/onboarding" replace />;

	const handleSignOut = async () => {
		try {
			await signOut();
			trackEvent("user_signed_out");
			resetUser();
			await navigate({ to: "/sign-in" });
		} catch (err) {
			log.error("Sign out failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		}
	};

	return (
		<div className="p-8">
			<DashboardHeader name={household.name} onSignOut={handleSignOut} />
			<p className="text-gray-500">Welcome to your household dashboard.</p>
		</div>
	);
}
