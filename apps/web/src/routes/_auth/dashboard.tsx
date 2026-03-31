import { api } from "@convex/_generated/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { Navigate, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { DashboardHeader } from "../../components/routes/dashboard/DashboardHeader";
import { InvitePartnerSection } from "../../components/routes/dashboard/InvitePartnerSection";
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
	if (household === null) return <Navigate to="/onboarding" search={{ token: undefined }} replace />;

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
		<div className="p-8 flex flex-col gap-8">
			<DashboardHeader name={household.name} onSignOut={handleSignOut} />
			<div className="max-w-sm">
				<h2 className="text-lg font-medium mb-3">Invite your partner</h2>
				<InvitePartnerSection householdId={household._id} />
			</div>
		</div>
	);
}
