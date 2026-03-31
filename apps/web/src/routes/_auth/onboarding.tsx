import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CreateHouseholdForm } from "../../components/routes/onboarding/CreateHouseholdForm";
import { JoinHouseholdForm } from "../../components/routes/onboarding/JoinHouseholdForm";
import { OnboardingHeader } from "../../components/routes/onboarding/OnboardingHeader";
import { OnboardingTabSwitcher } from "../../components/routes/onboarding/OnboardingTabSwitcher";

export const Route = createFileRoute("/_auth/onboarding")({
	component: OnboardingPage,
});

function OnboardingPage() {
	const [activeTab, setActiveTab] = useState<"create" | "join">("create");

	return (
		<div className="min-h-screen flex items-center justify-center">
			<div className="w-full max-w-md p-8">
				<OnboardingHeader />
				<OnboardingTabSwitcher activeTab={activeTab} onSwitch={setActiveTab} />
				{activeTab === "create" && <CreateHouseholdForm />}
				{activeTab === "join" && <JoinHouseholdForm />}
			</div>
		</div>
	);
}
