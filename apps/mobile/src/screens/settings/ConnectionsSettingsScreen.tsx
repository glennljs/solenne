import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Text, View } from "react-native";

import { api } from "@/convex/api";
import { StatusPill } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { AddToContactsButton } from "@/screens/AddToContactsButton";
import { CopyTextButton } from "@/screens/CopyTextButton";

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
	const canCopyAddress = Boolean(forwardingInbox?.forwardingAddress);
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
				<View className="flex-row flex-wrap items-center gap-2 mt-1">
					<CopyTextButton
						accessibilityLabel="Copy forwarding address"
						disabled={!canCopyAddress}
						label="Copy address"
						onCopied={() =>
							trackEvent("forwarding_address_copied", {
								kind: "address",
								source: "settings",
							})
						}
						text={forwardingInbox?.forwardingAddress ?? ""}
					/>
					{canCopyAddress && forwardingInbox?.forwardingAddress ? (
						<AddToContactsButton
							forwardingAddress={forwardingInbox.forwardingAddress}
							source="settings_connections"
						/>
					) : null}
				</View>
			</View>

			<SettingsGroup
				title="Email setup"
				footer="Forward emails to this address and Solenne will extract items automatically."
			>
				<SettingsRow
					icon="mail"
					iconBackground={mixColor(solenneColors.sage, 0.16)}
					iconColor={solenneColors.sageDark}
					label="Set up auto-forwarding"
					description="Gmail filters — set up on the web, from a computer."
					showChevron
					onPress={() => {
						trackEvent("gmail_setup_opened", { source: "settings" });
						router.push("/forwarding");
					}}
				/>
			</SettingsGroup>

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
