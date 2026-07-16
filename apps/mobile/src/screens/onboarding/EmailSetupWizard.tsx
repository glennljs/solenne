import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import {
	type ForwardingPreview,
	ForwardingPreviewStatus,
} from "./ForwardingPreviewStatus";
import { SimpleForwarding } from "./SimpleForwarding";

interface EmailSetupWizardProps {
	forwardingAddress?: string;
	/**
	 * v2 onboarding: the live preview payload from getMobileOnboardingState.
	 * When present, the Continue footer is replaced with the reactive
	 * ForwardingPreviewStatus region. Legacy users never receive it.
	 */
	preview?: ForwardingPreview;
	/** Called after the step is recorded; the screen owns where to navigate next. */
	onDone: () => void;
}

// Mobile email setup is manual forwarding only. Automatic Gmail forwarding
// requires desktop Gmail settings that aren't reachable on mobile, so that
// path lives on the web app (see ForwardingSetupScreen).
export const EmailSetupWizard = ({
	forwardingAddress,
	preview,
	onDone,
}: EmailSetupWizardProps) => {
	const completeForwardingFilterStep = useMutation(
		api.onboarding.completeForwardingFilterStep,
	);
	const [isCompleting, setIsCompleting] = useState(false);

	const completeStep = async (outcome: "confirmed" | "skipped") => {
		if (isCompleting) return;
		setIsCompleting(true);
		try {
			await completeForwardingFilterStep({ outcome });
			trackEvent(
				outcome === "confirmed"
					? "forwarding_filter_onboarding_confirmed"
					: "forwarding_filter_onboarding_skipped",
			);
			onDone();
		} catch (err) {
			console.warn("Complete forwarding onboarding failed", {
				message: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setIsCompleting(false);
		}
	};

	return (
		<SimpleForwarding
			forwardingAddress={forwardingAddress}
			onComplete={() => void completeStep("confirmed")}
			footer={
				preview ? (
					<ForwardingPreviewStatus
						preview={preview}
						isCompleting={isCompleting}
						onConfirm={() => void completeStep("confirmed")}
						onSkip={() => void completeStep("skipped")}
					/>
				) : undefined
			}
		/>
	);
};
