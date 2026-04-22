import { api } from "@convex/_generated/api";
import { useNavigate } from "@tanstack/react-router";
import { trackEvent } from "../../../lib/analytics";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import { ForwardingAddressCard } from "./ForwardingAddressCard";
import { GmailConnectionCard } from "./GmailConnectionCard";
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
				title="Gmail"
				description="Connect your Gmail for automatic email scanning."
			>
				<GmailConnectionCard
					connected={forwardingInbox?.status === "active"}
					onOpenSetup={handleOpenSetup}
				/>
			</SettingsSection>
			<SettingsSection
				title="Forwarding address"
				description="Forward emails to this address and Solenne will extract items automatically."
			>
				<ForwardingAddressCard forwardingAddress={forwardingAddress} />
			</SettingsSection>
		</div>
	);
};
