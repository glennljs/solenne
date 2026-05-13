import { api } from "@convex/_generated/api";
import { useNavigate } from "@tanstack/react-router";
import { trackEvent } from "../../../lib/analytics";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import { EmailUsageSection } from "./EmailUsageSection";
import { ForwardingAddressCard } from "./ForwardingAddressCard";
import { GmailFilterHintCard } from "./GmailFilterHintCard";
import { SettingsSection } from "./SettingsSection";

export const ConnectionsSettingsSection = () => {
	const navigate = useNavigate();
	const household = useQuery(api.households.getCurrentHousehold);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip",
	);
	const forwardingAddress =
		forwardingInbox && "forwardingAddress" in forwardingInbox
			? forwardingInbox.forwardingAddress
			: "Forwarding address pending";
	const isActive = forwardingInbox?.status === "active";

	const handleOpenSetup = async () => {
		trackEvent("gmail_setup_opened", { source: "settings" });
		await navigate({
			to: "/onboarding",
			search: {
				step: "forwarding-filter",
				tab: undefined,
				invite: undefined,
				inviteStatus: undefined,
			},
		});
	};

	return (
		<div className="space-y-6">
			<SettingsSection
				title="Email forwarding"
				description="Forward emails to this address and Solenne will extract items automatically."
			>
				<div className="space-y-4">
					<ForwardingAddressCard
						forwardingAddress={forwardingAddress}
						active={isActive}
					/>
					<GmailFilterHintCard onOpenSetup={handleOpenSetup} />
				</div>
			</SettingsSection>
			{household ? <EmailUsageSection householdId={household._id} /> : null}
		</div>
	);
};
