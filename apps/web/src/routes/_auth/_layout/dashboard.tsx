import { api } from "@convex/_generated/api";
import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { HouseholdSection } from "../../../components/routes/dashboard/HouseholdSection";
import { InvitePartnerSection } from "../../../components/routes/dashboard/InvitePartnerSection";
import { ItemsList } from "../../../components/routes/dashboard/ItemsList";
import { LoadingScreen } from "../../../components/LoadingScreen";

export const Route = createFileRoute("/_auth/_layout/dashboard")({
	component: DashboardPage,
});

function DashboardPage() {
	const household = useQuery(api.households.getCurrentHousehold);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);

	if (household === undefined || members === undefined) return <LoadingScreen />;
	if (household === null) return <Navigate to="/onboarding" search={{ token: undefined }} replace />;

	return (
		<div className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-10">
			<HouseholdSection household={household} members={members} />
			{members.length === 1 && (
				<section>
					<h2 className="text-lg font-medium mb-3">Invite your partner</h2>
					<InvitePartnerSection householdId={household._id} />
				</section>
			)}
			<ItemsList householdId={household._id} />
		</div>
	);
}
