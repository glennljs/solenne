import { StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";
import { demoUser } from "@/demo/demoData";

import { SettingsGroup, SettingsRow, SettingsSubScreen } from "./components";

const initialsFor = (name: string) =>
	name
		.split(/\s+/)
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();

export const AccountSettingsScreen = () => (
	<SettingsSubScreen title="Account">
		<View style={styles.profileBlock}>
			<Avatar initials={initialsFor(demoUser.name)} size="lg" />
			<Text style={styles.name}>{demoUser.name}</Text>
			<Text style={styles.email}>{demoUser.email}</Text>
		</View>

		<SettingsGroup title="Profile">
			<SettingsRow
				label="Name"
				value={demoUser.name}
				showChevron
				onPress={() => undefined}
			/>
			<SettingsRow label="Email" value={demoUser.email} />
		</SettingsGroup>

		<SettingsGroup title="Session">
			<SettingsRow
				label="Sign out"
				tone="accent"
				onPress={() => undefined}
			/>
		</SettingsGroup>

		<SettingsGroup title="Danger zone" footer="Permanently removes your account and household data.">
			<SettingsRow
				label="Delete account"
				tone="danger"
				onPress={() => undefined}
			/>
		</SettingsGroup>
	</SettingsSubScreen>
);

const styles = StyleSheet.create({
	profileBlock: {
		alignItems: "center",
		gap: solenneSpacing[2],
		paddingVertical: solenneSpacing[3]
	},
	name: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 22,
		lineHeight: 28
	},
	email: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 14,
		lineHeight: 20
	}
});
