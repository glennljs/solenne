import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { useEffect, useRef } from "react";
import { Text, View } from "react-native";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import { FullScreenStatus } from "@/navigation/FullScreenStatus";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import { EmailSetupWizard } from "./EmailSetupWizard";
import { HouseholdChooser } from "./HouseholdChooser";
import { IntroCarousel } from "./IntroCarousel";
import { NotificationsPrompt } from "./NotificationsPrompt";
import { PaywallStep } from "./PaywallStep";

// Drives the linear onboarding flow purely from getMobileOnboardingState:
//   intro -> household -> forwarding -> notifications -> complete
// Each step records its completion via a mutation; the query re-runs and the
// next step renders, so steps never navigate to one another by hand.
export const OnboardingScreen = () => {
	const { invite, inviteStatus } = useLocalSearchParams<{
		invite?: string;
		inviteStatus?: string;
	}>();
	const { isAuthenticated, isLoading } = useConvexAuth();

	const onboarding = useQuery(
		api.onboarding.getMobileOnboardingState,
		isAuthenticated ? {} : "skip",
	);

	const markIntroSeen = useMutation(api.users.markMobileIntroSeen);
	const enrollMobileOnboardingV2 = useMutation(
		api.users.enrollMobileOnboardingV2,
	);

	const hasTrackedForwardingStepRef = useRef(false);
	const hasEnrolledV2Ref = useRef(false);

	const resolvedInviteStatus =
		inviteStatus === "accepted" ||
		inviteStatus === "expired" ||
		inviteStatus === "missing" ||
		inviteStatus === "revoked"
			? inviteStatus
			: undefined;

	useEffect(() => {
		// Brand-new users latch into v2 here; everyone else no-ops. Fired
		// independently of the state query, which reactively re-runs after the latch.
		if (!isAuthenticated || hasEnrolledV2Ref.current) return;
		hasEnrolledV2Ref.current = true;
		void enrollMobileOnboardingV2({});
	}, [isAuthenticated, enrollMobileOnboardingV2]);

	useEffect(() => {
		if (
			onboarding?.step !== "forwarding" ||
			hasTrackedForwardingStepRef.current
		) {
			return;
		}
		hasTrackedForwardingStepRef.current = true;
		trackEvent("forwarding_filter_onboarding_viewed");
	}, [onboarding?.step]);

	if (isLoading) {
		return <FullScreenStatus message="Getting things ready" />;
	}

	if (!isAuthenticated) {
		return <Redirect href="/sign-in" />;
	}

	if (onboarding === undefined) {
		return <FullScreenStatus message="Setting up your space" />;
	}

	switch (onboarding.step) {
		case "intro":
			return (
				<IntroCarousel
					onFinish={() => {
						void markIntroSeen({});
					}}
				/>
			);
		case "household":
			return (
				<ScreenScaffold respectSafeArea avoidKeyboard>
					<OnboardingHeader />
					<HouseholdChooser
						initialInviteHandoffId={invite}
						initialInviteStatus={resolvedInviteStatus}
						suggestedDisplayName={onboarding.suggestedName}
						variant={onboarding.cohort === "v2" ? "v2" : "legacy"}
					/>
				</ScreenScaffold>
			);
		case "forwarding":
			// onDone is a no-op: completing the wizard records the step, the query
			// re-runs, and this screen advances to the notifications step. Rendered
			// full-bleed (like the intro and notifications steps) so the editorial
			// layout owns its own safe area.
			return (
				<EmailSetupWizard
					forwardingAddress={onboarding.forwardingAddress}
					preview={onboarding.cohort === "v2" ? onboarding.preview : undefined}
					onDone={() => {}}
				/>
			);
		case "notifications":
			return <NotificationsPrompt />;
		case "paywall":
			return <PaywallStep householdId={onboarding.householdId} />;
		default:
			// "complete" — setup is finished, drop the user into the app.
			return <Redirect href="/inbox" />;
	}
};

const OnboardingHeader = () => (
	<View className="items-center flex-row gap-2 pt-4">
		<View className="items-center bg-sage rounded-full h-[28px] justify-center w-[28px]">
			<Text className="text-surface font-display text-[16px] leading-[20px]">
				S
			</Text>
		</View>
		<Text className="text-espresso font-display text-[20px]">Solenne</Text>
	</View>
);
