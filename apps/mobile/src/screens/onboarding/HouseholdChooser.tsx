import { useState } from "react";

import { Card } from "@/design/primitives";
import { CreateHouseholdForm } from "./CreateHouseholdForm";
import { JoinHouseholdForm } from "./JoinHouseholdForm";
import { OnboardingTabSwitcher } from "./OnboardingTabSwitcher";

type OnboardingTab = "create" | "join";

interface HouseholdChooserProps {
	initialInviteHandoffId?: string;
	initialInviteStatus?: "accepted" | "expired" | "missing" | "revoked";
}

export const HouseholdChooser = ({
	initialInviteHandoffId,
	initialInviteStatus,
}: HouseholdChooserProps) => {
	const [activeTab, setActiveTab] = useState<OnboardingTab>(
		initialInviteHandoffId || initialInviteStatus ? "join" : "create",
	);

	return (
		<Card padding="lg">
			<OnboardingTabSwitcher activeTab={activeTab} onSwitch={setActiveTab} />
			{activeTab === "create" ? (
				<CreateHouseholdForm />
			) : (
				<JoinHouseholdForm
					initialInviteHandoffId={initialInviteHandoffId}
					initialInviteStatus={initialInviteStatus}
				/>
			)}
		</Card>
	);
};
