import { api } from "@convex/_generated/api";
import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { HouseholdSection } from "../../../components/routes/dashboard/HouseholdSection";
import { InvitePartnerSection } from "../../../components/routes/dashboard/InvitePartnerSection";
import { CandidateReviewSection } from "../../../components/routes/dashboard/CandidateReviewSection";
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

	if (household === undefined || members === undefined)
		return <LoadingScreen />;
	if (household === null)
		return (
			<Navigate
				to="/onboarding"
				search={{
					step: undefined,
					tab: undefined,
					invite: undefined,
					inviteStatus: undefined,
				}}
				replace
			/>
		);

	return (
		<div className="px-5 md:px-10 py-8 md:py-10 max-w-4xl flex flex-col gap-8">
			<HouseholdSection members={members} />
			<CandidateReviewSection householdId={household._id} />
			<ItemsList householdId={household._id} />
			{members.length === 1 && (
				<section className="border border-[var(--outline-variant)]/30 rounded-xl p-5">
					<h2 className="font-headline text-lg text-[var(--on-surface)] mb-4">
						Invite your partner
					</h2>
					<InvitePartnerSection householdId={household._id} />
				</section>
			)}
		</div>
	);
}
