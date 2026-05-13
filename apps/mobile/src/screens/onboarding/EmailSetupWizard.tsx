import { useMutation } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import { AdvancedForwarding } from "./AdvancedForwarding";
import { SetupChooser } from "./SetupChooser";
import { SimpleForwarding } from "./SimpleForwarding";

type EmailSetupStep = "chooser" | "simple" | "advanced";

type GmailVerification = {
	messageId: string;
	receivedAt: number;
	subject?: string;
	fromAddress?: string;
	status?: "link" | "code" | "emailOnly";
	confirmationUrl?: string;
	confirmationCode?: string;
} | null;

interface EmailSetupWizardProps {
	forwardingAddress?: string;
	gmailVerification: GmailVerification;
	scrollToTop?: () => void;
}

export const EmailSetupWizard = ({
	forwardingAddress,
	gmailVerification,
	scrollToTop,
}: EmailSetupWizardProps) => {
	const router = useRouter();
	const completeForwardingFilterStep = useMutation(
		api.onboarding.completeForwardingFilterStep,
	);
	const [step, setStep] = useState<EmailSetupStep>("chooser");
	const previousStep = useRef(step);

	useEffect(() => {
		if (previousStep.current === step) {
			return;
		}
		previousStep.current = step;
		scrollToTop?.();
	}, [step, scrollToTop]);

	const handleComplete = async (outcome: "confirmed" | "skipped") => {
		try {
			await completeForwardingFilterStep({ outcome });
			trackEvent(
				outcome === "confirmed"
					? "forwarding_filter_onboarding_confirmed"
					: "forwarding_filter_onboarding_skipped",
			);
			router.replace("/inbox");
		} catch (err) {
			console.warn("Complete forwarding onboarding failed", {
				message: err instanceof Error ? err.message : String(err),
				outcome,
			});
		}
	};

	return (
		<View className="pt-4">
			{step === "chooser" && (
				<SetupChooser
					onChooseSimple={() => {
						trackEvent("email_setup_option_selected", {
							option: "simple",
							source: "chooser",
						});
						setStep("simple");
					}}
					onChooseAdvanced={() => {
						trackEvent("email_setup_option_selected", {
							option: "advanced",
							source: "chooser",
						});
						setStep("advanced");
					}}
				/>
			)}

			{step === "simple" && (
				<SimpleForwarding
					forwardingAddress={forwardingAddress}
					onBack={() => setStep("chooser")}
					onComplete={() => void handleComplete("confirmed")}
					onSwitchToAdvanced={() => {
						trackEvent("email_setup_option_selected", {
							option: "advanced",
							source: "switch",
						});
						setStep("advanced");
					}}
				/>
			)}

			{step === "advanced" && (
				<AdvancedForwarding
					forwardingAddress={forwardingAddress}
					gmailVerification={gmailVerification}
					onBack={() => setStep("chooser")}
					onComplete={() => void handleComplete("confirmed")}
					onSkip={() => void handleComplete("skipped")}
					onSwitchToSimple={() => {
						trackEvent("email_setup_option_selected", {
							option: "simple",
							source: "switch",
						});
						setStep("simple");
					}}
				/>
			)}
		</View>
	);
};
