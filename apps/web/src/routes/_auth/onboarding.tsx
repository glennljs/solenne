import { api } from "@convex/_generated/api";
import { Card } from "@solenne/ui";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { LoadingScreen } from "../../components/LoadingScreen";
import { AdvancedForwarding } from "../../components/routes/onboarding/AdvancedForwarding";
import { CreateHouseholdForm } from "../../components/routes/onboarding/CreateHouseholdForm";
import { JoinHouseholdForm } from "../../components/routes/onboarding/JoinHouseholdForm";
import { OnboardingHeader } from "../../components/routes/onboarding/OnboardingHeader";
import { OnboardingTabSwitcher } from "../../components/routes/onboarding/OnboardingTabSwitcher";
import { SetupChooser } from "../../components/routes/onboarding/SetupChooser";
import { SimpleForwarding } from "../../components/routes/onboarding/SimpleForwarding";
import { Logo } from "../../components/shell/Logo";
import { trackEvent } from "../../lib/analytics";
import { useConvexQuery as useQuery } from "../../lib/convexQuery";
import { log } from "../../lib/logger";

type OnboardingTab = "create" | "join";
type EmailSetupStep = "chooser" | "simple" | "advanced";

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

function getOnboardingTab(value: unknown): OnboardingTab | undefined {
	if (value === "create" || value === "join") {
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
		tab: getOnboardingTab(search.tab),
		invite: typeof search.invite === "string" ? search.invite : undefined,
		inviteStatus: getInviteRedirectStatus(search.inviteStatus),
	}),
	component: OnboardingPage,
});

function OnboardingPage() {
	const navigate = useNavigate({ from: Route.fullPath });
	const completeForwardingFilterStep = useMutation(
		api.onboarding.completeForwardingFilterStep,
	);
	const {
		step,
		tab,
		invite,
		inviteStatus: rawInviteStatus,
	} = Route.useSearch();
	const [emailSetupStep, setEmailSetupStep] =
		useState<EmailSetupStep>("chooser");
	const inviteStatus = getInviteRedirectStatus(rawInviteStatus);
	const stepState = useQuery(api.onboarding.getForwardingFilterStepState);
	const activeTab = tab ?? (invite || inviteStatus ? "join" : "create");
	const shouldForceForwardingStep = step === "forwarding-filter";

	useEffect(() => {
		if (
			stepState?.applicability === "pending" ||
			(shouldForceForwardingStep && stepState?.applicability === "completed")
		) {
			trackEvent("forwarding_filter_onboarding_viewed");
		}
	}, [shouldForceForwardingStep, stepState?.applicability]);

	const handleTabSwitch = (nextTab: OnboardingTab) => {
		void navigate({
			search: (currentSearch) => ({
				...currentSearch,
				tab: nextTab === "create" ? undefined : nextTab,
			}),
			replace: true,
		});
	};

	const handleEmailSetupComplete = async (outcome: "confirmed" | "skipped") => {
		try {
			await completeForwardingFilterStep({ outcome });
			trackEvent(
				outcome === "confirmed"
					? "forwarding_filter_onboarding_confirmed"
					: "forwarding_filter_onboarding_skipped",
			);
			await navigate({ to: "/inbox" });
		} catch (err) {
			const message =
				err instanceof Error
					? err.message
					: "Failed to save forwarding setup status.";
			log.error("Complete forwarding onboarding failed", { message, outcome });
		}
	};

	if (stepState === undefined) return <LoadingScreen />;
	if (
		stepState.applicability === "pending" ||
		(shouldForceForwardingStep && stepState.applicability === "completed")
	) {
		return (
			<div className="flex min-h-screen flex-col bg-cream">
				<header className="flex h-16 items-center justify-between border-oat border-b px-6 md:px-8">
					<Logo size="sm" />
					<div className="flex items-center gap-2 text-xs text-espresso-50">
						<span
							className={`h-2 w-2 rounded-full ${
								emailSetupStep === "chooser" ? "bg-sage" : "bg-sage"
							}`}
						/>
						<span
							className={`h-2 w-2 rounded-full ${
								emailSetupStep !== "chooser" ? "bg-sage" : "bg-oat"
							}`}
						/>
						<span className="ml-1">Email setup</span>
					</div>
				</header>

				<main className="flex flex-1 items-start justify-center px-6 py-12 md:px-8 md:py-16">
					<div className="w-full max-w-3xl">
						{emailSetupStep === "chooser" && (
							<SetupChooser
								onChooseSimple={() => setEmailSetupStep("simple")}
								onChooseAdvanced={() => setEmailSetupStep("advanced")}
							/>
						)}

						{emailSetupStep === "simple" && (
							<SimpleForwarding
								forwardingAddress={stepState.forwardingAddress}
								onBack={() => setEmailSetupStep("chooser")}
								onComplete={() => void handleEmailSetupComplete("confirmed")}
								onSwitchToAdvanced={() => setEmailSetupStep("advanced")}
							/>
						)}

						{emailSetupStep === "advanced" && (
							<AdvancedForwarding
								forwardingAddress={stepState.forwardingAddress}
								gmailVerification={stepState.gmailVerification}
								onBack={() => setEmailSetupStep("chooser")}
								onComplete={() => void handleEmailSetupComplete("confirmed")}
								onSkip={() => void handleEmailSetupComplete("skipped")}
								onSwitchToSimple={() => setEmailSetupStep("simple")}
							/>
						)}
					</div>
				</main>
			</div>
		);
	}
	if (stepState.applicability !== "noHousehold") {
		return <Navigate to="/inbox" replace />;
	}

	return (
		<div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(129,151,126,0.12),transparent_34%),linear-gradient(180deg,rgba(251,248,241,1),rgba(255,255,255,1))]">
			<div className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-5 py-10 md:px-8">
				<div className="grid w-full gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(22rem,28rem)] lg:items-center">
					<div className="max-w-xl">
						<OnboardingHeader />
						<p className="text-base leading-7 text-[var(--ui-color-espresso-50)]">
							Create the household first if you are starting fresh, or join the
							shared space from an invite if another adult already set it up.
						</p>
					</div>
					<Card padding="lg">
						<OnboardingTabSwitcher
							activeTab={activeTab}
							onSwitch={handleTabSwitch}
						/>
						{activeTab === "create" && <CreateHouseholdForm />}
						{activeTab === "join" && (
							<JoinHouseholdForm
								initialInviteHandoffId={invite}
								initialInviteStatus={inviteStatus}
							/>
						)}
					</Card>
				</div>
			</div>
		</div>
	);
}
