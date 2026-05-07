import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { api } from "@/convex/api";
import { useMobileSignOut } from "@/auth/useMobileSignOut";
import { Avatar } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";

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
	if (!prefs?.emailEnabled) return 0;
	const flags = [
		prefs.ingestionReceiptEnabled ?? true,
		prefs.dueSoonEnabled,
		prefs.assignmentAlertEnabled ?? false,
		prefs.digestEnabled
	];
	return flags.filter(Boolean).length;
};

export const SettingsScreen = () => {
	const router = useRouter();
	const user = useQuery(api.users.getCurrentUser);
	const resetProductTour = useMutation(api.users.resetProductTour);
	const household = useQuery(api.households.getCurrentHousehold);
	const notificationPrefs = useQuery(api.notifications.getCurrentPreferences);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip"
	);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip"
	);
	const { isSigningOut, signOut } = useMobileSignOut();
	const [resettingTour, setResettingTour] = useState(false);
	const memberCount = members?.length;
	const enabledCount = enabledNotificationCount(notificationPrefs);
	const displayName = user?.name?.trim() || user?.email || "Solenne member";
	const email = user?.email ?? "No email on file";
	const householdLabel =
		household?.name ??
		(memberCount === undefined
			? "Loading"
			: `${memberCount} member${memberCount === 1 ? "" : "s"}`);
	const notificationSummary =
		notificationPrefs === undefined
			? "Loading"
			: notificationPrefs?.emailEnabled
				? `${enabledCount} of 4 on`
				: "Off";
	const forwardingSummary =
		forwardingInbox === undefined
			? "Loading"
			: forwardingInbox?.status === "active"
				? "Forwarding"
				: forwardingInbox?.status === "error"
					? "Needs attention"
					: "Pending";

	const handleReplayTour = async () => {
		if (resettingTour) return;
		setResettingTour(true);
		try {
			await resetProductTour({});
			router.replace("/inbox");
		} catch (error) {
			console.warn("Product tour reset failed", {
				error: error instanceof Error ? error.message : String(error)
			});
		} finally {
			setResettingTour(false);
		}
	};

	return (
		<View style={styles.screen}>
			<View style={styles.header}>
				<Text style={typography.title}>Settings</Text>
			</View>

			<Pressable
				accessibilityRole="button"
				onPress={() => router.push("/settings/account")}
			>
				{({ pressed }) => (
					<View
						style={[
							styles.profileCard,
							pressed ? styles.profilePressed : null
						]}
					>
						<Avatar initials={initialsFor(displayName)} size="lg" />
						<View style={styles.profileBody}>
							<Text style={styles.profileName} numberOfLines={1}>
								{displayName}
							</Text>
							<Text style={styles.profileEmail} numberOfLines={1}>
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
			</SettingsGroup>

			<SettingsGroup title="About">
				<SettingsRow
					icon="play-circle"
					iconBackground={mixColor(solenneColors.typeEvent, 0.18)}
					iconColor={solenneColors.typeEvent}
					label={resettingTour ? "Starting tour" : "Replay product tour"}
					disabled={resettingTour}
					showChevron
					onPress={() => {
						void handleReplayTour();
					}}
				/>
				<SettingsRow
					icon="grid"
					iconBackground={solenneColors.oatLight}
					iconColor={solenneColors.espresso}
					label="Design gallery"
					description="Internal QA reference"
					showChevron
					onPress={() => router.push("/gallery")}
				/>
				<SettingsRow
					icon="info"
					iconBackground={solenneColors.oatLight}
					iconColor={solenneColors.espresso50}
					label="Version"
					value="0.1.0 (M01)"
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
	);
};

const styles = StyleSheet.create({
	screen: {
		gap: solenneSpacing[5]
	},
	header: {
		paddingHorizontal: solenneSpacing[1],
		paddingTop: solenneSpacing[2]
	},
	profileCard: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.xl,
		borderWidth: 1,
		flexDirection: "row",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[4]
	},
	profilePressed: {
		backgroundColor: solenneColors.oatLight
	},
	profileBody: {
		flex: 1,
		gap: 2
	},
	profileName: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 17,
		lineHeight: 22
	},
	profileEmail: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	}
});
