import { useQuery } from "convex/react";
import { Text, View } from "react-native";

import { api } from "@/convex/api";
import { ActivationChecklist } from "@/screens/inbox/ActivationChecklist";
import {
	getNotificationsChecklistStep,
	hasReceivedForwardedEmail,
} from "@/screens/inbox/inboxUtils";

import { SettingsSubScreen } from "./SettingsSubScreen";

export const GetStartedSettingsScreen = () => {
	const currentUser = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip",
	);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const items = useQuery(
		api.items.listByHousehold,
		household
			? { householdId: household._id, limit: 100, includeOpenItems: true }
			: "skip",
	);

	const hasReceivedEmail = hasReceivedForwardedEmail(forwardingInbox);
	const hasApprovedItem = (items?.length ?? 0) > 0;
	const hasHouseholdPartner = (members?.length ?? 0) > 1;

	return (
		<SettingsSubScreen>
			<View className="gap-1 px-1">
				<Text className="text-espresso font-body-bold text-[17px] leading-[22px]">
					Get started
				</Text>
				<Text className="text-espresso-50 font-body text-[13px] leading-[19px]">
					Your setup checklist — come back any time to pick up where you left
					off.
				</Text>
			</View>

			<ActivationChecklist
				forwardingAddress={forwardingInbox?.forwardingAddress}
				hasReceivedEmail={hasReceivedEmail}
				hasApprovedItem={hasApprovedItem}
				hasHouseholdPartner={hasHouseholdPartner}
				notificationsStep={getNotificationsChecklistStep(currentUser)}
			/>
		</SettingsSubScreen>
	);
};
