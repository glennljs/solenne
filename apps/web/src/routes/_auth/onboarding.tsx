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
import { OnboardingPaywall } from "../../components/routes/onboarding/OnboardingPaywall";
import { OnboardingTabSwitcher } from "../../components/routes/onboarding/OnboardingTabSwitcher";
import { SetupChooser } from "../../components/routes/onboarding/SetupChooser";
import { SimpleForwarding } from "../../components/routes/onboarding/SimpleForwarding";
import { Logo } from "../../components/shell/Logo";
import { trackEvent } from "../../lib/analytics";
import { convexQuery, useConvexQuery as useQuery } from "../../lib/convexQuery";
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

function scrollToTop() {
	document.documentElement.scrollTop = 0;
	document.body.scrollTop = 0;
	window.scrollTo({ left: 0, top: 0, behavior: "auto" });
}

function scrollToTopAfterLayout() {
	scrollToTop();
	window.requestAnimationFrame(scrollToTop);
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
	loader: async ({ context: { queryClient } }) => {
		try {
			await queryClient.prefetchQuery(
				convexQuery(api.onboarding.getForwardingFilterStepState),
			);
		} catch {
			// Prefetching is best-effort. The onboarding route will surface query errors.
		}
	},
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
	const shouldForceForwardingStep = step === "forwarding-filter";
	const [emailSetupStep, setEmailSetupStep] = useState<EmailSetupStep>(
		shouldForceForwardingStep ? "advanced" : "chooser",
	);
	const inviteStatus = getInviteRedirectStatus(rawInviteStatus);
	const stepState = useQuery(api.onboarding.getForwardingFilterStepState);
	const currentUser = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const access = useQuery(
		api.billing.getAccess,
		household ? { householdId: household._id } : "skip",
	);
	const activeTab = tab ?? (invite || inviteStatus ? "join" : "create");

	useEffect(() => {
		if (
			stepState?.applicability === "pending" ||
			(shouldForceForwardingStep && stepState?.applicability === "completed")
		) {
			trackEvent("forwarding_filter_onboarding_viewed");
		}
	}, [shouldForceForwardingStep, stepState?.applicability]);

	const handleTabSwitch = (nextTab: OnboardingTab) => {
		trackEvent("onboarding_tab_selected", { tab: nextTab });
		void navigate({
			search: (currentSearch) => ({
				...currentSearch,
				tab: nextTab === "create" ? undefined : nextTab,
			}),
			replace: true,
		}).then(scrollToTopAfterLayout);
	};

	const handleEmailSetupStepChange = (nextStep: EmailSetupStep) => {
		setEmailSetupStep(nextStep);
		scrollToTopAfterLayout();
	};

	const handleEmailSetupComplete = async (outcome: "confirmed" | "skipped") => {
		try {
			await completeForwardingFilterStep({ outcome });
			trackEvent(
				outcome === "confirmed"
					? "forwarding_filter_onboarding_confirmed"
					: "forwarding_filter_onboarding_skipped",
			);
			// Settings re-entry (?step=forwarding-filter) goes straight back to the
			// inbox. In the normal flow we let stepState advance reactively to
			// "completed", which renders the trial paywall (or falls through to the
			// inbox when it isn't needed) without a manual navigation.
			if (shouldForceForwardingStep) {
				await navigate({ to: "/inbox" });
			}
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
								onChooseSimple={() => {
									trackEvent("email_setup_option_selected", {
										option: "simple",
										source: "chooser",
									});
									handleEmailSetupStepChange("simple");
								}}
								onChooseAdvanced={() => {
									trackEvent("email_setup_option_selected", {
										option: "advanced",
										source: "chooser",
									});
									handleEmailSetupStepChange("advanced");
								}}
							/>
						)}

						{emailSetupStep === "simple" && (
							<SimpleForwarding
								forwardingAddress={stepState.forwardingAddress}
								onBack={() => handleEmailSetupStepChange("chooser")}
								onComplete={() => void handleEmailSetupComplete("confirmed")}
								onSwitchToAdvanced={() => {
									trackEvent("email_setup_option_selected", {
										option: "advanced",
										source: "switch",
									});
									handleEmailSetupStepChange("advanced");
								}}
							/>
						)}

						{emailSetupStep === "advanced" && (
							<AdvancedForwarding
								forwardingAddress={stepState.forwardingAddress}
								gmailVerification={stepState.gmailVerification}
								onBack={() => handleEmailSetupStepChange("chooser")}
								onComplete={() => void handleEmailSetupComplete("confirmed")}
								onSkip={() => void handleEmailSetupComplete("skipped")}
								onSwitchToSimple={() => {
									trackEvent("email_setup_option_selected", {
										option: "simple",
										source: "switch",
									});
									handleEmailSetupStepChange("simple");
								}}
							/>
						)}
					</div>
				</main>
			</div>
		);
	}
	// The household creator has finished forwarding. Offer the trial paywall once
	// (owners only, billing enforced, not yet entitled, not already skipped) before
	// dropping into the inbox. Joiners ("notCreator") never see it.
	if (stepState.applicability === "completed") {
		if (
			currentUser === undefined ||
			household === undefined ||
			access === undefined
		) {
			return <LoadingScreen />;
		}
		const shouldShowPaywall =
			currentUser !== null &&
			household !== null &&
			access?.enforced === true &&
			!access.entitlementActive &&
			currentUser.onboardingPaywallSeenAt === undefined;
		if (shouldShowPaywall) {
			return (
				<OnboardingPaywall
					householdId={household._id}
					appUserId={currentUser._id}
					customerEmail={currentUser.email ?? undefined}
					onDone={() => void navigate({ to: "/inbox", replace: true })}
				/>
			);
		}
		return <Navigate to="/inbox" replace />;
	}
	if (stepState.applicability !== "noHousehold") {
		return <Navigate to="/inbox" replace />;
	}

	return (
		<div className="relative min-h-screen overflow-hidden bg-[var(--ui-color-cream)]">
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 select-none"
			>
				<div className="absolute -right-[14%] -top-48 h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(129,151,126,0.22),transparent_65%)] blur-2xl" />
				<div className="absolute -bottom-56 -left-[14%] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(217,204,180,0.5),transparent_65%)] blur-2xl" />
				<div
					className="absolute inset-0 opacity-[0.04] mix-blend-multiply"
					style={{
						backgroundImage:
							"url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' stitchTiles='stitch'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")",
					}}
				/>
			</div>

			<div
				aria-hidden
				className="pointer-events-none absolute left-6 top-6 font-[var(--ui-font-mono)] text-[0.7rem] uppercase tracking-[0.28em] text-[var(--ui-color-espresso-50)] md:left-8 md:top-8"
			>
				Solenne · Onboarding
			</div>

			<div className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center px-5 py-20 md:px-8 md:py-24">
				<div className="grid w-full gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(22rem,27rem)] lg:items-center lg:gap-16">
					<OnboardingHeader />

					<div className="relative">
						<div
							aria-hidden
							className="absolute inset-0 translate-x-2 translate-y-3 rounded-[var(--ui-radius-xl)] border border-[var(--ui-color-sage)]/30"
						/>
						<Card padding="lg" className="relative">
							<OnboardingTabSwitcher
								activeTab={activeTab}
								onSwitch={handleTabSwitch}
							/>
							{activeTab === "create" && (
								<CreateHouseholdForm
									suggestedDisplayName={stepState.suggestedName}
								/>
							)}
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
		</div>
	);
}
