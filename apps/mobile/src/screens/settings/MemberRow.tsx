import type { Id } from "@convex/_generated/dataModel";
import { StyleSheet, Text, View } from "react-native";

import { Avatar, Badge, Button } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";

const initialsFor = (name: string) =>
	name
		.split(/\s+/)
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();

type MemberRowProps = {
	member: {
		role: "owner" | "member";
		userId: Id<"users">;
		userEmail?: string;
		userName?: string;
	};
	currentUserId?: Id<"users">;
	isOwner: boolean;
	user: {
		email?: string;
		name?: string;
	};
	onRemove: (userId: Id<"users">, displayName: string) => void;
};

export const MemberRow = ({
	currentUserId,
	isOwner,
	member,
	onRemove,
	user
}: MemberRowProps) => {
	const name = user.name ?? member.userName ?? user.email ?? "Household member";
	const email = user.email ?? member.userEmail ?? "No email on file";
	const canRemove = isOwner && member.userId !== currentUserId;

	return (
		<View style={styles.memberRow}>
			<Avatar initials={initialsFor(name)} size="md" />
			<View style={styles.memberBody}>
				<Text style={styles.memberName} numberOfLines={1}>
					{name}
				</Text>
				<Text style={styles.memberEmail} numberOfLines={1}>
					{email}
				</Text>
			</View>
			<Badge tone={member.role === "owner" ? "success" : "neutral"}>
				{member.role}
			</Badge>
			{canRemove ? (
				<Button
					size="sm"
					variant="dangerGhost"
					onPress={() => onRemove(member.userId, name)}
				>
					Remove
				</Button>
			) : null}
		</View>
	);
};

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
