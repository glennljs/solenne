import { Feather } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import * as Application from "expo-application";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { storeUrl } from "expo-store-review";
import { Pressable, Text, View } from "react-native";
import { useMobileSignOut } from "@/auth/useMobileSignOut";
import { api } from "@/convex/api";
import { Avatar } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { typography } from "@/design/typography";
import { trackEvent } from "@/lib/analytics";
import { openWriteReview } from "@/lib/storeReview";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

import { SettingsGroup } from "./settings/SettingsGroup";
import { SettingsRow } from "./settings/SettingsRow";

const initialsFor = (name: string) =>
	name
		.split(/\s+/)
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();

type NotificationPrefs = FunctionReturnType<
	typeof api.notifications.getCurrentPreferences
>;

const enabledNotificationCount = (prefs: NotificationPrefs | undefined) => {
	if (!prefs) return 0;
	const flags = [
		prefs.ingestionReceiptEnabled ?? true,
		prefs.dueSoonEnabled,
		prefs.assignmentAlertEnabled ?? false,
		prefs.digestEnabled,
	];
	return flags.filter(Boolean).length;
};

const getNotificationSummary = (
	prefs: NotificationPrefs | undefined,
	enabledCount: number,
) => {
	if (prefs === undefined) return "Loading";
	if (!prefs) return "Off";
	const emailEnabled = prefs.emailEnabled;
	const pushEnabled = prefs.pushEnabled ?? false;
	if (emailEnabled && pushEnabled) return `Email ${enabledCount}/4, push on`;
	if (emailEnabled) return `Email ${enabledCount}/4`;
	if (pushEnabled) return `Push ${enabledCount}/4`;
	return "Off";
};

type BillingAccess = FunctionReturnType<typeof api.billing.getAccess>;

const getBillingSummary = (access: BillingAccess): string => {
	if (!access) return "No plan";
	if (access.plan === "comp") return "Comped";
	switch (access.status) {
		case "trialing":
			return "Trial";
		case "active":
			return "Active";
		case "in_grace":
			return "Grace";
		case "expired":
			return "Expired";
		case "canceled":
			return "Canceled";
		default:
			return "No plan";
	}
};

const appVersion =
	Constants.expoConfig?.version ??
	Application.nativeApplicationVersion ??
	"development";

export const SettingsScreen = () => {
	const router = useRouter();
	const user = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const notificationPrefs = useQuery(api.notifications.getCurrentPreferences);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip",
	);
	const access = useQuery(
		api.billing.getAccess,
		household ? { householdId: household._id } : "skip",
	);
	const { isSigningOut, signOut } = useMobileSignOut();
	const memberCount = members?.length;
	const enabledCount = enabledNotificationCount(notificationPrefs);
	const displayName = user?.name?.trim() || user?.email || "Solenne member";
	const email = user?.email ?? "No email on file";
	const householdLabel =
		household?.name ??
		(memberCount === undefined
			? "Loading"
			: `${memberCount} member${memberCount === 1 ? "" : "s"}`);
	const notificationSummary = getNotificationSummary(
		notificationPrefs,
		enabledCount,
	);
	const billingSummary =
		access === undefined ? "Loading" : getBillingSummary(access);
	const forwardingSummary =
		forwardingInbox === undefined
			? "Loading"
			: forwardingInbox?.status === "active"
				? "Forwarding"
				: forwardingInbox?.status === "error"
					? "Needs attention"
					: "Pending";

	const storeLink = storeUrl();

	return (
		<ScreenScaffold
			header={
				<View className="px-1">
					<Text style={typography.title}>Settings</Text>
				</View>
			}
		>
			<View className="gap-5">
				<Pressable
					accessibilityRole="button"
					onPress={() => router.push("/settings/account")}
					className="bg-surface border-oat border rounded-xl active:bg-oat-light"
				>
					{({ pressed: _pressed }) => (
						<View className="flex-row items-center gap-3 px-4 py-4">
							<Avatar initials={initialsFor(displayName)} size="lg" />
							<View className="flex-1 gap-[2px]">
								<Text
									className="text-espresso font-body-bold text-[17px] leading-[22px]"
									numberOfLines={1}
								>
									{displayName}
								</Text>
								<Text
									className="text-espresso-50 font-body text-[13px] leading-[18px]"
									numberOfLines={1}
								>
									{email}
								</Text>
							</View>
							<Feather
								name="chevron-right"
								size={20}
								color={solenneColors.stone}
							/>
						</View>
					)}
				</Pressable>

				<SettingsGroup>
					<SettingsRow
						icon="bell"
						iconBackground={mixColor(solenneColors.sage, 0.16)}
						iconColor={solenneColors.sageDark}
						label="Notifications"
						value={notificationSummary}
						showChevron
						onPress={() => router.push("/settings/notifications")}
					/>
					<SettingsRow
						icon="mail"
						iconBackground={mixColor(solenneColors.typeForm, 0.18)}
						iconColor={solenneColors.typeForm}
						label="Connections"
						value={forwardingSummary}
						showChevron
						onPress={() => router.push("/settings/connections")}
					/>
					<SettingsRow
						icon="users"
						iconBackground={mixColor(solenneColors.typePickup, 0.18)}
						iconColor={solenneColors.typePickup}
						label="Household"
						value={householdLabel}
						showChevron
						onPress={() => router.push("/settings/household")}
					/>
					<SettingsRow
						icon="credit-card"
						iconBackground={mixColor(solenneColors.typePayment, 0.16)}
						iconColor={solenneColors.typePayment}
						label="Billing"
						value={billingSummary}
						showChevron
						onPress={() => router.push("/settings/billing")}
					/>
				</SettingsGroup>

				<SettingsGroup title="Guides">
					<SettingsRow
						icon="check-circle"
						iconBackground={mixColor(solenneColors.sage, 0.16)}
						iconColor={solenneColors.sageDark}
						label="Get started"
						description="Revisit your setup checklist"
						showChevron
						onPress={() => router.push("/settings/get-started")}
					/>
					<SettingsRow
						icon="grid"
						iconBackground={mixColor(solenneColors.typePickup, 0.18)}
						iconColor={solenneColors.typePickup}
						label="Home screen widget"
						description="Add Today to your Home Screen"
						showChevron
						onPress={() => router.push("/settings/widget")}
					/>
				</SettingsGroup>

				<SettingsGroup title="About">
					{storeLink && (
						<SettingsRow
							icon="star"
							iconBackground={mixColor(solenneColors.sage, 0.16)}
							iconColor={solenneColors.sageDark}
							label="Rate Solenne"
							showChevron
							onPress={() => {
								trackEvent("rating_settings_rate_tapped", { surface: "ios" });
								void openWriteReview();
							}}
						/>
					)}
					<SettingsRow
						icon="info"
						iconBackground={solenneColors.oatLight}
						iconColor={solenneColors.espresso50}
						label="Version"
						value={appVersion}
					/>
				</SettingsGroup>

				<SettingsGroup>
					<SettingsRow
						disabled={isSigningOut}
						label={isSigningOut ? "Signing out" : "Sign out"}
						tone="danger"
						onPress={() => {
							void signOut();
						}}
					/>
				</SettingsGroup>
			</View>
		</ScreenScaffold>
	);
};
