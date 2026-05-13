import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Text, View } from "react-native";

import { api } from "@/convex/api";
import { StatusPill } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { MARKETING_HOME_URL, openExternalUrl } from "@/lib/externalLinks";
import { CopyTextButton } from "@/screens/CopyTextButton";

import { EmailUsageCard } from "./EmailUsageCard";
import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";
import { SettingsSubScreen } from "./SettingsSubScreen";

export const ConnectionsSettingsScreen = () => {
	const router = useRouter();
	const household = useQuery(api.households.getCurrentHousehold);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip",
	);
	const isLoading = household === undefined || forwardingInbox === undefined;
	const isActive = forwardingInbox?.status === "active";
	const forwardingAddress =
		forwardingInbox?.forwardingAddress ?? "Forwarding address pending";
	const lastReceivedAt = forwardingInbox?.lastReceivedAt;

	useEffect(() => {
		trackEvent("settings_viewed", { tab: "connected" });
	}, []);

	return (
		<SettingsSubScreen>
			<View className="bg-surface border-oat border rounded-xl gap-2 p-4">
				<View className="items-center flex-row justify-between">
					<Text className="text-espresso font-body-bold text-[14px] leading-[20px]">
						Forwarding address
					</Text>
					<StatusPill tone={isActive ? "success" : "neutral"}>
						{isLoading ? "Loading" : isActive ? "Active" : "Pending"}
					</StatusPill>
				</View>
				<Text
					className="text-espresso font-mono-medium text-[13px] leading-[18px]"
					numberOfLines={1}
					ellipsizeMode="middle"
				>
					{forwardingAddress}
				</Text>
				<CopyTextButton
					accessibilityLabel="Copy forwarding address"
					className="self-start mt-1"
					disabled={!forwardingInbox?.forwardingAddress}
					label="Copy address"
					onCopied={() =>
						trackEvent("forwarding_address_copied", {
							kind: "address",
							source: "settings",
						})
					}
					text={forwardingInbox?.forwardingAddress ?? ""}
				/>
			</View>

			<SettingsGroup
				title="Email setup"
				footer="Forward emails to this address and Solenne will extract items automatically."
			>
				<SettingsRow
					icon="mail"
					iconBackground={mixColor(solenneColors.sage, 0.16)}
					iconColor={solenneColors.sageDark}
					label="Open Gmail setup guide"
					description="Auto-forwarding filters for Gmail."
					showChevron
					onPress={() => {
						trackEvent("gmail_setup_opened", { source: "settings" });
						router.push({
							pathname: "/onboarding",
							params: { step: "forwarding-filter" },
						});
					}}
				/>
				<SettingsRow
					icon="external-link"
					iconBackground={solenneColors.oatLight}
					iconColor={solenneColors.espresso}
					label="Other email providers"
					description="Outlook, Yahoo, iCloud, and more."
					showChevron
					onPress={() => {
						void openExternalUrl(MARKETING_HOME_URL);
					}}
				/>
			</SettingsGroup>

			{household ? <EmailUsageCard householdId={household._id} /> : null}

			<SettingsGroup title="Source">
				<SettingsRow label="Label" value="Forwarding Email" />
				<SettingsRow
					label="Last received"
					value={
						lastReceivedAt
							? new Date(lastReceivedAt).toLocaleString("en-US", {
									month: "short",
									day: "numeric",
									hour: "numeric",
									minute: "2-digit",
								})
							: isLoading
								? "Loading"
								: "Not yet"
					}
				/>
			</SettingsGroup>
		</SettingsSubScreen>
	);
};
