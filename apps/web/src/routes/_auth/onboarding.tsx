import { api } from "@convex/_generated/api";
import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useState } from "react";
import { LoadingScreen } from "../../components/LoadingScreen";
import { CreateHouseholdForm } from "../../components/routes/onboarding/CreateHouseholdForm";
import { JoinHouseholdForm } from "../../components/routes/onboarding/JoinHouseholdForm";
import { OnboardingHeader } from "../../components/routes/onboarding/OnboardingHeader";
import { OnboardingTabSwitcher } from "../../components/routes/onboarding/OnboardingTabSwitcher";

export const Route = createFileRoute("/_auth/onboarding")({
	validateSearch: (search) => ({
		token: typeof search.token === "string" ? search.token : undefined,
	}),
	component: OnboardingPage,
});

function OnboardingPage() {
	const { token } = Route.useSearch();
	const household = useQuery(api.households.getCurrentHousehold);
	const [activeTab, setActiveTab] = useState<"create" | "join">(
		token ? "join" : "create",
	);

	if (household === undefined) return <LoadingScreen />;
	if (household !== null) {
		return (
			<Navigate
				to="/dashboard"
				search={{
					gmail: undefined,
					reason: undefined,
				}}
				replace
			/>
		);
	}

	return (
		<div className="min-h-screen flex items-center justify-center">
			<div className="w-full max-w-md p-8">
				<OnboardingHeader />
				<OnboardingTabSwitcher activeTab={activeTab} onSwitch={setActiveTab} />
				{activeTab === "create" && <CreateHouseholdForm />}
				{activeTab === "join" && <JoinHouseholdForm initialToken={token} />}
			</div>
		</div>
	);
}
