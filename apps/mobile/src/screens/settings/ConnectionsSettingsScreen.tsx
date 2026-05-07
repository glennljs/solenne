import { Feather } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { Pressable, Text, View } from "react-native";
import clsx from "clsx";

import { api } from "@/convex/api";
import { StatusPill } from "@/design/primitives";
import { mixColor, solenneColors, solenneRadii } from "@/design/tokens";

import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";
import { SettingsSubScreen } from "./SettingsSubScreen";

export const ConnectionsSettingsScreen = () => {
	const router = useRouter();
	const household = useQuery(api.households.getCurrentHousehold);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip"
	);
	const isLoading = household === undefined || forwardingInbox === undefined;
	const isActive = forwardingInbox?.status === "active";
	const forwardingAddress =
		forwardingInbox?.forwardingAddress ?? "Forwarding address pending";
	const lastReceivedAt = forwardingInbox?.lastReceivedAt;

	return (
		<SettingsSubScreen>
			<View className="bg-surface border-oat border rounded-xl gap-2 p-4">
				<View className="items-center flex-row justify-between">
					<Text className="text-espresso font-body-bold text-[14px] leading-[20px]">Forwarding address</Text>
					<StatusPill tone={isActive ? "success" : "neutral"}>
						{isLoading ? "Loading" : isActive ? "Active" : "Pending"}
					</StatusPill>
				</View>
				<Text className="text-espresso font-mono-medium text-[13px] leading-[18px]" numberOfLines={1} ellipsizeMode="middle">
					{forwardingAddress}
				</Text>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Copy forwarding address"
					disabled={!forwardingInbox?.forwardingAddress}
					onPress={() => Clipboard.setStringAsync(forwardingAddress)}
					style={{ backgroundColor: mixColor(solenneColors.sage, 0.12) }}
					className={clsx(
						"items-center self-start rounded-full flex-row gap-[6px] mt-1 px-3 py-[6px]",
						!forwardingInbox?.forwardingAddress && "opacity-50"
					)}
				>
					<Feather name="copy" size={14} color={solenneColors.sageDark} />
					<Text className="text-sage-dark font-body-medium text-[12px] leading-[16px]">Copy address</Text>
				</Pressable>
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
					onPress={() =>
						router.push({
							pathname: "/onboarding",
							params: { step: "forwarding-filter" }
						})
					}
				/>
				<SettingsRow
					icon="external-link"
					iconBackground={solenneColors.oatLight}
					iconColor={solenneColors.espresso}
					label="Other email providers"
					description="Outlook, Yahoo, iCloud, and more."
					showChevron
					onPress={() => undefined}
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
									minute: "2-digit"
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
