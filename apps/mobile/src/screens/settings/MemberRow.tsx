import type { Id } from "@convex/_generated/dataModel";
import { Text, View } from "react-native";

import { Avatar, Badge, Button } from "@/design/primitives";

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
	user,
}: MemberRowProps) => {
	const name = user.name ?? member.userName ?? user.email ?? "Household member";
	const email = user.email ?? member.userEmail ?? "No email on file";
	const canRemove = isOwner && member.userId !== currentUserId;

	return (
		<View className="items-center flex-row gap-3 px-3 py-3">
			<Avatar initials={initialsFor(name)} size="md" />
			<View className="flex-1 gap-[2px]">
				<Text
					className="text-espresso font-body-medium text-[15px] leading-[20px]"
					numberOfLines={1}
				>
					{name}
				</Text>
				<Text
					className="text-espresso-50 font-body text-[12px] leading-[16px]"
					numberOfLines={1}
				>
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
