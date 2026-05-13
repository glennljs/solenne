import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { AdvancedForwardingFiltersStep } from "./AdvancedForwardingFiltersStep";
import type {
	FilterState,
	GmailVerification,
	VerificationProgress,
	VerificationState,
} from "./AdvancedForwardingTypes";
import { AdvancedForwardingVerificationStep } from "./AdvancedForwardingVerificationStep";
import { ForwardingStepLayout } from "./ForwardingStepLayout";

interface AdvancedForwardingProps {
	forwardingAddress?: string;
	gmailVerification: GmailVerification;
	onBack: () => void;
	onComplete: () => void;
	onSkip: () => void;
	onSwitchToSimple: () => void;
}

const FALLBACK_FORWARDING_ADDRESS = "lee-family@solenne.app";

function getVerificationDisplayState(
	progress: VerificationProgress,
	gmailVerification: GmailVerification,
): VerificationState {
	if (progress === "verified") return "verified";
	if (progress === "error") return "error";
	if (gmailVerification) return "email-received";
	if (progress === "checking") return "waiting";
	return "pending";
}

export const AdvancedForwarding = ({
	forwardingAddress = FALLBACK_FORWARDING_ADDRESS,
	gmailVerification,
	onBack,
	onComplete,
	onSkip,
	onSwitchToSimple,
}: AdvancedForwardingProps) => {
	const [verificationProgress, setVerificationProgress] =
		useState<VerificationProgress>("idle");
	const [filterState, setFilterState] = useState<FilterState>("not-started");
	const [saving, setSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const [filterExpanded, setFilterExpanded] = useState(false);
	const hasTrackedVerificationRef = useRef(false);

	const verificationState = getVerificationDisplayState(
		verificationProgress,
		gmailVerification,
	);
	const isVerified = verificationState === "verified";

	useEffect(() => {
		if (!gmailVerification || hasTrackedVerificationRef.current) return;
		hasTrackedVerificationRef.current = true;
		trackEvent("forwarding_filter_verification_surfaced");
	}, [gmailVerification]);

	const handleSendVerification = () => {
		trackEvent("gmail_verification_check_requested");
		setErrorMessage("");
		setVerificationProgress(gmailVerification ? "idle" : "checking");
	};

	const handleConfirmLink = () => {
		setSaving(true);
		if (gmailVerification?.confirmationUrl) {
			trackEvent("gmail_confirmation_link_opened");
			void Linking.openURL(gmailVerification.confirmationUrl);
		}
		setTimeout(() => {
			setVerificationProgress("verified");
			setSaving(false);
		}, 2000);
	};

	return (
		<ForwardingStepLayout
			onBack={onBack}
			iconName="flash-outline"
			title="Automated Gmail forwarding"
			subtitle="Set it up once, school emails flow in automatically"
		>
			<AdvancedForwardingVerificationStep
				forwardingAddress={forwardingAddress}
				gmailVerification={gmailVerification}
				verificationState={verificationState}
				saving={saving}
				errorMessage={errorMessage}
				onCheckVerification={handleSendVerification}
				onConfirmLink={handleConfirmLink}
				onMarkVerified={() => setVerificationProgress("verified")}
				onRetry={() => {
					setVerificationProgress("idle");
					setErrorMessage("");
				}}
				onSkip={onSkip}
				onSwitchToSimple={onSwitchToSimple}
			/>

			<AdvancedForwardingFiltersStep
				filterState={filterState}
				filterExpanded={filterExpanded}
				forwardingAddress={forwardingAddress}
				isVerified={isVerified}
				onFilterExpandedChange={setFilterExpanded}
				onFilterStateChange={setFilterState}
			/>

			<Pressable
				accessibilityRole="button"
				onPress={onComplete}
				disabled={!isVerified}
				className="flex-row items-center justify-center gap-2 rounded-xl py-3.5 mb-3"
				style={{
					backgroundColor: solenneColors.sage,
					opacity: isVerified ? 1 : 0.4,
				}}
			>
				<Text className="font-body-medium text-[15px] text-white">
					Finish setup
				</Text>
				<Ionicons name="arrow-forward" size={16} color="white" />
			</Pressable>

			<Pressable
				accessibilityRole="button"
				onPress={onSkip}
				className="items-center py-2 mb-5"
			>
				<Text className="font-body text-[13px] text-espresso-50">
					Skip for now — I'll finish later
				</Text>
			</Pressable>

			<View
				className="flex-row items-center gap-3 border-t pt-5"
				style={{ borderColor: solenneColors.oat }}
			>
				<Ionicons
					name="mail-outline"
					size={16}
					color={solenneColors.espresso50}
				/>
				<Text className="flex-1 font-body text-[13px] text-espresso-50">
					Too much setup?{" "}
					<Text
						className="font-body-medium text-sage"
						onPress={onSwitchToSimple}
					>
						Switch to simple forwarding
					</Text>
				</Text>
			</View>
		</ForwardingStepLayout>
	);
};
