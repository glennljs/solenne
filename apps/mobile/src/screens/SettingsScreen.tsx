import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";
import {
	demoMembers,
	demoNotificationPrefs,
	demoSource,
	demoUser
} from "@/demo/demoData";

import { SettingsGroup, SettingsRow } from "./settings/components";

const initialsFor = (name: string) =>
	name
		.split(/\s+/)
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();

const enabledNotificationCount = () => {
	if (!demoNotificationPrefs.emailEnabled) return 0;
	const flags = [
		demoNotificationPrefs.ingestionReceiptEnabled,
		demoNotificationPrefs.dueSoonEnabled,
		demoNotificationPrefs.assignmentAlertEnabled,
		demoNotificationPrefs.digestEnabled
	];
	return flags.filter(Boolean).length;
};

export const SettingsScreen = () => {
	const router = useRouter();
	const memberCount = demoMembers.length;
	const enabledCount = enabledNotificationCount();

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
						<Avatar initials={initialsFor(demoUser.name)} size="lg" />
						<View style={styles.profileBody}>
							<Text style={styles.profileName} numberOfLines={1}>
								{demoUser.name}
							</Text>
							<Text style={styles.profileEmail} numberOfLines={1}>
								{demoUser.email}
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
					value={
						demoNotificationPrefs.emailEnabled
							? `${enabledCount} of 4 on`
							: "Off"
					}
					showChevron
					onPress={() => router.push("/settings/notifications")}
				/>
				<SettingsRow
					icon="mail"
					iconBackground={mixColor(solenneColors.typeForm, 0.18)}
					iconColor={solenneColors.typeForm}
					label="Connections"
					value={demoSource.status === "active" ? "Forwarding" : "Paused"}
					showChevron
					onPress={() => router.push("/settings/connections")}
				/>
				<SettingsRow
					icon="users"
					iconBackground={mixColor(solenneColors.typePickup, 0.18)}
					iconColor={solenneColors.typePickup}
					label="Household"
					value={`${memberCount} member${memberCount === 1 ? "" : "s"}`}
					showChevron
					onPress={() => router.push("/settings/household")}
				/>
			</SettingsGroup>

			<SettingsGroup title="About">
				<SettingsRow
					icon="play-circle"
					iconBackground={mixColor(solenneColors.typeEvent, 0.18)}
					iconColor={solenneColors.typeEvent}
					label="Replay product tour"
					showChevron
					onPress={() => undefined}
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
					label="Sign out"
					tone="danger"
					onPress={() => undefined}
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
