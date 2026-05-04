import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { StatusPill } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import { demoSource } from "@/demo/demoData";

import { SettingsGroup, SettingsRow, SettingsSubScreen } from "./components";

export const ConnectionsSettingsScreen = () => {
	const isActive = demoSource.status === "active";

	return (
		<SettingsSubScreen>
			<View style={styles.forwardingCard}>
				<View style={styles.forwardingHeader}>
					<Text style={styles.cardTitle}>Forwarding address</Text>
					<StatusPill tone={isActive ? "success" : "neutral"}>
						{isActive ? "Active" : "Paused"}
					</StatusPill>
				</View>
				<Text style={styles.address} numberOfLines={1} ellipsizeMode="middle">
					{demoSource.forwardingAddress}
				</Text>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Copy forwarding address"
					onPress={() => Clipboard.setStringAsync(demoSource.forwardingAddress)}
					style={styles.copyButton}
				>
					<Feather name="copy" size={14} color={solenneColors.sageDark} />
					<Text style={styles.copyText}>Copy address</Text>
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
					onPress={() => undefined}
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
				<SettingsRow label="Label" value={demoSource.label} />
				<SettingsRow
					label="Last received"
					value={new Date(demoSource.lastReceivedAt).toLocaleString("en-US", {
						month: "short",
						day: "numeric",
						hour: "numeric",
						minute: "2-digit"
					})}
				/>
			</SettingsGroup>
		</SettingsSubScreen>
	);
};

const styles = StyleSheet.create({
	forwardingCard: {
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.xl,
		borderWidth: 1,
		gap: solenneSpacing[2],
		padding: solenneSpacing[4]
	},
	forwardingHeader: {
		alignItems: "center",
		flexDirection: "row",
		justifyContent: "space-between"
	},
	cardTitle: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 14,
		lineHeight: 20
	},
	address: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 13,
		lineHeight: 18
	},
	copyButton: {
		alignItems: "center",
		alignSelf: "flex-start",
		backgroundColor: mixColor(solenneColors.sage, 0.12),
		borderRadius: solenneRadii.full,
		flexDirection: "row",
		gap: 6,
		marginTop: solenneSpacing[1],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: 6
	},
	copyText: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	}
});
