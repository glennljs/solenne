import { ArrowRight, Mail, Zap } from "lucide-react";
import { useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { AdvancedForwardingFiltersStep } from "./AdvancedForwardingFiltersStep";
import type {
	FilterState,
	GmailVerification,
	VerificationProgress,
	VerificationState,
} from "./AdvancedForwardingTypes";
import { AdvancedForwardingVerificationStep } from "./AdvancedForwardingVerificationStep";
import { ForwardingStepLayout } from "./ForwardingStepLayout";

type AdvancedForwardingProps = {
	forwardingAddress?: string;
	gmailVerification: GmailVerification;
	onBack: () => void;
	onComplete: () => void;
	onSkip: () => void;
	onSwitchToSimple: () => void;
};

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
	const verificationState = getVerificationDisplayState(
		verificationProgress,
		gmailVerification,
	);

	const handleSendVerification = () => {
		setErrorMessage("");
		trackEvent("gmail_verification_check_requested");
		setVerificationProgress(gmailVerification ? "idle" : "checking");
	};

	const handleConfirmLink = () => {
		setSaving(true);
		if (gmailVerification?.confirmationUrl) {
			trackEvent("gmail_confirmation_link_opened");
			window.open(
				gmailVerification.confirmationUrl,
				"_blank",
				"noopener,noreferrer",
			);
		}
		window.setTimeout(() => {
			setVerificationProgress("verified");
			setSaving(false);
		}, 2000);
	};

	const isVerified = verificationState === "verified";

	return (
		<ForwardingStepLayout
			onBack={onBack}
			icon={<Zap className="h-5 w-5 text-sage-dark" />}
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

			<div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
				<button
					type="button"
					onClick={onComplete}
					disabled={!isVerified}
					className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-none bg-sage px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
				>
					Finish setup
					<ArrowRight className="h-4 w-4" />
				</button>
				<button
					type="button"
					onClick={onSkip}
					className="cursor-pointer border-none bg-transparent text-sm text-espresso-50 transition-colors hover:text-espresso"
				>
					Skip for now — I'll finish later
				</button>
			</div>

			<div className="mt-6 flex items-center gap-3 border-oat border-t pt-6">
				<Mail className="h-4 w-4 shrink-0 text-espresso-50" />
				<p className="m-0 text-sm text-espresso-50">
					Too much setup?{" "}
					<button
						type="button"
						onClick={onSwitchToSimple}
						className="cursor-pointer border-none bg-transparent p-0 font-medium text-sm text-sage underline decoration-sage/30 hover:text-sage-dark hover:decoration-sage"
					>
						Switch to simple forwarding
					</button>
				</p>
			</div>
		</ForwardingStepLayout>
	);
};
