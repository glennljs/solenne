import { useEffect, useRef, useState } from "react";

import { Card } from "@/design/primitives";
import { trackEvent } from "@/lib/analytics";
import { CreateHouseholdForm } from "./CreateHouseholdForm";
import { JoinHouseholdForm } from "./JoinHouseholdForm";
import { OnboardingTabSwitcher } from "./OnboardingTabSwitcher";

type OnboardingTab = "create" | "join";

interface HouseholdChooserProps {
	initialInviteHandoffId?: string;
	initialInviteStatus?: "accepted" | "expired" | "missing" | "revoked";
	suggestedDisplayName?: string;
	variant?: "legacy" | "v2";
}

export const HouseholdChooser = ({
	initialInviteHandoffId,
	initialInviteStatus,
	suggestedDisplayName,
	variant = "legacy",
}: HouseholdChooserProps) => {
	const [activeTab, setActiveTab] = useState<OnboardingTab>(
		initialInviteHandoffId || initialInviteStatus ? "join" : "create",
	);
	const initialTabRef = useRef(activeTab);

	useEffect(() => {
		trackEvent("onboarding_household_viewed", { tab: initialTabRef.current });
	}, []);

	const handleSwitch = (nextTab: OnboardingTab) => {
		if (nextTab !== activeTab) {
			trackEvent("onboarding_tab_selected", { tab: nextTab });
		}
		setActiveTab(nextTab);
	};

	return (
		<Card padding="lg">
			<OnboardingTabSwitcher activeTab={activeTab} onSwitch={handleSwitch} />
			{activeTab === "create" ? (
				<CreateHouseholdForm
					suggestedDisplayName={suggestedDisplayName}
					variant={variant}
				/>
			) : (
				<JoinHouseholdForm
					initialInviteHandoffId={initialInviteHandoffId}
					initialInviteStatus={initialInviteStatus}
				/>
			)}
		</Card>
	);
};
