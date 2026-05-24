import { useMutation } from "convex/react";
import { View } from "react-native";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import { SimpleForwarding } from "./SimpleForwarding";

interface EmailSetupWizardProps {
	forwardingAddress?: string;
	/** Called after the step is recorded; the screen owns where to navigate next. */
	onDone: () => void;
}

// Mobile email setup is manual forwarding only. Automatic Gmail forwarding
// requires desktop Gmail settings that aren't reachable on mobile, so that
// path lives on the web app (see ForwardingSetupScreen).
export const EmailSetupWizard = ({
	forwardingAddress,
	onDone,
}: EmailSetupWizardProps) => {
	const completeForwardingFilterStep = useMutation(
		api.onboarding.completeForwardingFilterStep,
	);

	const handleComplete = async () => {
		try {
			await completeForwardingFilterStep({ outcome: "confirmed" });
			trackEvent("forwarding_filter_onboarding_confirmed");
			onDone();
		} catch (err) {
			console.warn("Complete forwarding onboarding failed", {
				message: err instanceof Error ? err.message : String(err),
			});
		}
	};

	return (
		<View className="pt-4">
			<SimpleForwarding
				forwardingAddress={forwardingAddress}
				onComplete={() => void handleComplete()}
			/>
		</View>
	);
};
