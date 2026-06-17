import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Text, View } from "react-native";

import { api } from "@/convex/api";
import { StatusPill } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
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
	const access = useQuery(
		api.billing.getAccess,
		household ? { householdId: household._id } : "skip",
	);
	const isLoading = household === undefined || forwardingInbox === undefined;
	const isActive = forwardingInbox?.status === "active";
	// Don't let members copy or share a forwarding address the household can't
	// actually use — gate on the same access helper the backend ingestion gate
	// reads. But only treat a false gate as a hard lock when billing enforcement
	// is on: while dark (`ENFORCE_BILLING` off) the backend still processes for
	// everyone, so an existing unmirrored/uncomped household must keep the copy
	// action rather than read as locked.
	const forwardingLocked = access?.enforced && !access.canActivateForwarding;
	const canCopyAddress =
		Boolean(forwardingInbox?.forwardingAddress) &&
		access !== undefined &&
		!forwardingLocked;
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
				{forwardingLocked ? (
					<Text className="text-espresso-50 font-body text-[12px] leading-[16px] mt-1">
						Forwarding is locked until this household has trial, paid, or comp
						access. Manage it in Settings → Billing.
					</Text>
				) : null}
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
