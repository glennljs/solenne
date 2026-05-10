import { useConvexAuth, useQuery } from "convex/react";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { ScrollView, Text, View } from "react-native";

import { api } from "@/convex/api";
import { FullScreenStatus } from "@/navigation/FullScreenStatus";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import { HouseholdChooser } from "./HouseholdChooser";
import { EmailSetupWizard } from "./EmailSetupWizard";

export const OnboardingScreen = () => {
	const { invite, inviteStatus, step } = useLocalSearchParams<{
		invite?: string;
		inviteStatus?: string;
		step?: string;
	}>();
	const router = useRouter();
	const { isAuthenticated, isLoading } = useConvexAuth();
	const scrollRef = useRef<ScrollView>(null);
	const scrollToTop = useCallback(() => {
		scrollRef.current?.scrollTo({ y: 0, animated: false });
	}, []);

	const stepState = useQuery(
		api.onboarding.getForwardingFilterStepState,
		isAuthenticated ? {} : "skip",
	);

	const shouldForceForwardingStep = step === "forwarding-filter";

	const resolvedInviteStatus =
		inviteStatus === "accepted" ||
		inviteStatus === "expired" ||
		inviteStatus === "missing" ||
		inviteStatus === "revoked"
			? inviteStatus
			: undefined;

	useEffect(() => {
		if (!isLoading && !isAuthenticated) {
			router.replace("/sign-in");
		}
	}, [isAuthenticated, isLoading, router]);

	if (isLoading) {
		return <FullScreenStatus title="Loading Solenne" body="Checking your session." />;
	}

	if (!isAuthenticated) {
		return <Redirect href="/sign-in" />;
	}

	if (stepState === undefined) {
		return <FullScreenStatus title="Setting up" body="Loading your onboarding status." />;
	}

	if (
		stepState.applicability === "pending" ||
		(shouldForceForwardingStep && stepState.applicability === "completed")
	) {
		return (
			<ScreenScaffold ref={scrollRef} respectSafeArea>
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
		<ScreenScaffold respectSafeArea>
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
			<Text className="text-surface font-display text-[16px] leading-[20px]">S</Text>
		</View>
		<Text className="text-espresso font-display text-[20px]">Solenne</Text>
	</View>
);
