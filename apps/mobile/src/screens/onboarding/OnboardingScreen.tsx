import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { type ScrollView, Text, View } from "react-native";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import { FullScreenStatus } from "@/navigation/FullScreenStatus";
import { registerPushNotifications } from "@/notifications/registerPushNotifications";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import { EmailSetupWizard } from "./EmailSetupWizard";
import { HouseholdChooser } from "./HouseholdChooser";
import { IntroCarousel } from "./IntroCarousel";

export const OnboardingScreen = () => {
	const { invite, inviteStatus, step } = useLocalSearchParams<{
		invite?: string;
		inviteStatus?: string;
		step?: string;
	}>();
	const { isAuthenticated, isLoading } = useConvexAuth();
	const scrollRef = useRef<ScrollView>(null);
	const scrollToTop = useCallback(() => {
		scrollRef.current?.scrollTo({ y: 0, animated: false });
	}, []);

	const currentUser = useQuery(
		api.users.getCurrentUser,
		isAuthenticated ? {} : "skip",
	);
	const markIntroSeen = useMutation(api.users.markMobileIntroSeen);
	const registerPushDevice = useMutation(api.notifications.registerPushDevice);
	const updatePrefs = useMutation(api.notifications.updateCurrentPreferences);
	const markPushPrompted = useMutation(
		api.notifications.markPushPermissionPrompted,
	);

	const handleRequestNotifications = useCallback(async () => {
		try {
			const result = await registerPushNotifications(registerPushDevice);
			await markPushPrompted({});
			if (result.status === "registered") {
				await updatePrefs({ pushEnabled: true });
			}
		} catch (error) {
			await markPushPrompted({}).catch(() => {});
			console.warn("Push notification registration failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		}
	}, [markPushPrompted, registerPushDevice, updatePrefs]);

	const stepState = useQuery(
		api.onboarding.getForwardingFilterStepState,
		isAuthenticated ? {} : "skip",
	);

	const shouldForceForwardingStep = step === "forwarding-filter";
	const hasTrackedForwardingStepRef = useRef(false);

	const resolvedInviteStatus =
		inviteStatus === "accepted" ||
		inviteStatus === "expired" ||
		inviteStatus === "missing" ||
		inviteStatus === "revoked"
			? inviteStatus
			: undefined;

	useEffect(() => {
		const shouldShowForwardingStep =
			stepState?.applicability === "pending" ||
			(shouldForceForwardingStep && stepState?.applicability === "completed");
		if (!shouldShowForwardingStep || hasTrackedForwardingStepRef.current) {
			return;
		}
		hasTrackedForwardingStepRef.current = true;
		trackEvent("forwarding_filter_onboarding_viewed");
	}, [shouldForceForwardingStep, stepState?.applicability]);

	if (isLoading) {
		return (
			<FullScreenStatus title="Loading Solenne" body="Checking your session." />
		);
	}

	if (!isAuthenticated) {
		return <Redirect href="/sign-in" />;
	}

	if (stepState === undefined || currentUser === undefined) {
		return (
			<FullScreenStatus
				title="Setting up"
				body="Loading your onboarding status."
			/>
		);
	}

	if (currentUser && currentUser.mobileIntroSeenAt === undefined) {
		return (
			<IntroCarousel
				onFinish={() => {
					void markIntroSeen({});
				}}
				onRequestNotifications={handleRequestNotifications}
			/>
		);
	}

	if (
		stepState.applicability === "pending" ||
		(shouldForceForwardingStep && stepState.applicability === "completed")
	) {
		return (
			<ScreenScaffold ref={scrollRef} respectSafeArea avoidKeyboard>
				<View className="gap-2">
					<OnboardingHeader />
					<EmailSetupWizard
						forwardingAddress={stepState.forwardingAddress}
						gmailVerification={stepState.gmailVerification}
						scrollToTop={scrollToTop}
					/>
				</View>
			</ScreenScaffold>
		);
	}

	if (stepState.applicability !== "noHousehold") {
		return <Redirect href="/inbox" />;
	}

	return (
		<ScreenScaffold respectSafeArea avoidKeyboard>
			<OnboardingHeader />
			<HouseholdChooser
				initialInviteHandoffId={invite}
				initialInviteStatus={resolvedInviteStatus}
			/>
		</ScreenScaffold>
	);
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
