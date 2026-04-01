import { api } from "@convex/_generated/api";
import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { GmailConnectionFeedbackBanner } from "../../../components/GmailConnectionFeedbackBanner";
import { HouseholdSection } from "../../../components/routes/dashboard/HouseholdSection";
import { InvitePartnerSection } from "../../../components/routes/dashboard/InvitePartnerSection";
import { CandidateReviewSection } from "../../../components/routes/dashboard/CandidateReviewSection";
import { ItemsList } from "../../../components/routes/dashboard/ItemsList";
import { LoadingScreen } from "../../../components/LoadingScreen";
import { useGmailConnectionBanner } from "../../../lib/useGmailConnectionBanner";

export const Route = createFileRoute("/_auth/_layout/dashboard")({
	validateSearch: (search) => ({
		gmail:
			search.gmail === "connected" || search.gmail === "error"
				? (search.gmail as "connected" | "error")
				: undefined,
		reason: typeof search.reason === "string" ? search.reason : undefined,
	}),
	component: DashboardPage,
});

function DashboardPage() {
	const search = Route.useSearch();
	const household = useQuery(api.households.getCurrentHousehold);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const { banner, dismissBanner } = useGmailConnectionBanner({
		gmail: search.gmail,
		reason: search.reason,
		to: "/dashboard",
	});

	if (household === undefined || members === undefined)
		return <LoadingScreen />;
	if (household === null)
		return <Navigate to="/onboarding" search={{ token: undefined }} replace />;

	return (
		<div className="px-5 md:px-8 py-6 md:py-7 flex flex-col gap-7">
			{banner && (
				<GmailConnectionFeedbackBanner
					title={banner.title}
					message={banner.message}
					tone={banner.tone}
					onDismiss={dismissBanner}
				/>
			)}
			<HouseholdSection members={members} />
			{members.length === 1 && (
				<section>
					<div className="flex justify-between items-center mb-3.5 mt-1.5">
						<h2 className="font-display font-bold text-base tracking-[-0.01em]">
							Invite your partner
						</h2>
					</div>
					<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] p-4 shadow-[var(--solenne-card-shadow)]">
						<InvitePartnerSection householdId={household._id} />
					</div>
				</section>
			)}
			<CandidateReviewSection householdId={household._id} />
			<ItemsList householdId={household._id} />
		</div>
	);
}
