import { api } from "@convex/_generated/api";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useState } from "react";
import { LoadingScreen } from "../../components/LoadingScreen";
import { CreateHouseholdForm } from "../../components/routes/onboarding/CreateHouseholdForm";
import { ForwardingFilterOnboardingStep } from "../../components/routes/onboarding/ForwardingFilterOnboardingStep";
import { JoinHouseholdForm } from "../../components/routes/onboarding/JoinHouseholdForm";
import { OnboardingHeader } from "../../components/routes/onboarding/OnboardingHeader";
import { OnboardingTabSwitcher } from "../../components/routes/onboarding/OnboardingTabSwitcher";

function getInviteRedirectStatus(value: unknown) {
	if (
		value === "accepted" ||
		value === "expired" ||
		value === "missing" ||
		value === "revoked"
	) {
		return value;
	}

	return undefined;
}

export const Route = createFileRoute("/_auth/onboarding")({
	validateSearch: (search) => ({
		step:
			search.step === "forwarding-filter"
				? ("forwarding-filter" as const)
				: undefined,
		invite: typeof search.invite === "string" ? search.invite : undefined,
		inviteStatus: getInviteRedirectStatus(search.inviteStatus),
	}),
	component: OnboardingPage,
});

function OnboardingPage() {
	const { step, invite, inviteStatus: rawInviteStatus } = Route.useSearch();
	const inviteStatus = getInviteRedirectStatus(rawInviteStatus);
	const stepState = useQuery(api.onboarding.getForwardingFilterStepState);
	const [activeTab, setActiveTab] = useState<"create" | "join">(
		invite || inviteStatus ? "join" : "create",
	);
	const shouldForceForwardingStep = step === "forwarding-filter";

	if (stepState === undefined) return <LoadingScreen />;
	if (
		stepState.applicability === "pending" ||
		(shouldForceForwardingStep && stepState.applicability === "completed")
	) {
		return (
			<ForwardingFilterOnboardingStep
				householdName={stepState.householdName}
				forwardingAddress={stepState.forwardingAddress}
				gmailVerification={stepState.gmailVerification}
			/>
		);
	}
	if (stepState.applicability !== "noHousehold") {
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
				{activeTab === "join" && (
					<JoinHouseholdForm
						initialInviteHandoffId={invite}
						initialInviteStatus={inviteStatus}
					/>
				)}
			</div>
		</div>
	);
}
