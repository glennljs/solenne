import { StyleSheet, Text, View } from "react-native";

import { Avatar, Badge } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneSpacing } from "@/design/tokens";
import {
	demoHousehold,
	demoInvites,
	demoMembers,
	type DemoMember
} from "@/demo/demoData";

import { SettingsGroup, SettingsRow, SettingsSubScreen } from "./components";

const initialsFor = (name: string) =>
	name
		.split(/\s+/)
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();

export const HouseholdSettingsScreen = () => (
	<SettingsSubScreen title="Household">
		<SettingsGroup title="Details">
			<SettingsRow
				label="Name"
				value={demoHousehold.name}
				showChevron
				onPress={() => undefined}
			/>
			<SettingsRow
				label="Timezone"
				value={demoHousehold.timezone}
				showChevron
				onPress={() => undefined}
			/>
		</SettingsGroup>

		<SettingsGroup
			title={`Members · ${demoMembers.length}`}
			footer="Members share a single inbox, calendar, and notification preferences."
		>
			{demoMembers.map((member) => (
				<MemberRow key={member._id} member={member} />
			))}
			<SettingsRow
				icon="plus"
				iconBackground={mixColor(solenneColors.sage, 0.16)}
				iconColor={solenneColors.sageDark}
				label="Invite member"
				tone="accent"
				onPress={() => undefined}
			/>
		</SettingsGroup>

		{demoInvites.length > 0 ? (
			<SettingsGroup title="Pending invites">
				{demoInvites.map((invite) => (
					<SettingsRow
						key={invite._id}
						icon="clock"
						iconBackground={mixColor(solenneColors.typePayment, 0.16)}
						iconColor={solenneColors.typePayment}
						label={invite.email}
						description={`Expires ${new Date(invite.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
						rightSlot={<Badge tone="warning">{invite.status}</Badge>}
					/>
				))}
			</SettingsGroup>
		) : null}
	</SettingsSubScreen>
);

type MemberRowProps = {
	member: DemoMember;
};

const MemberRow = ({ member }: MemberRowProps) => (
	<View style={styles.memberRow}>
		<Avatar initials={initialsFor(member.userName)} size="md" />
		<View style={styles.memberBody}>
			<Text style={styles.memberName} numberOfLines={1}>
				{member.userName}
			</Text>
			<Text style={styles.memberEmail} numberOfLines={1}>
				{member.userEmail}
			</Text>
		</View>
		<Badge tone={member.role === "owner" ? "success" : "neutral"}>
			{member.role}
		</Badge>
	</View>
);

const styles = StyleSheet.create({
	memberRow: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[3]
	},
	memberBody: {
		flex: 1,
		gap: 2
	},
	memberName: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 15,
		lineHeight: 20
	},
	memberEmail: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16
	}
});
