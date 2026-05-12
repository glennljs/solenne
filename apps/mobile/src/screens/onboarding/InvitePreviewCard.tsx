import {
	formatInviteRole,
	formatInviteTimestamp,
	type InviteRole,
} from "@solenne/invites";
import { Text, View } from "react-native";
import { Badge } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";

interface InvitePreviewCardProps {
	title: string;
	description: string;
	role?: InviteRole;
	householdName?: string;
	inviterName?: string;
	expiresAt?: number;
	tone?: "default" | "destructive";
}

const destructiveBg = mixColor(solenneColors.typeDeadline, 0.06);
const destructiveBorder = mixColor(solenneColors.typeDeadline, 0.22);

export const InvitePreviewCard = ({
	title,
	description,
	role,
	householdName,
	inviterName,
	expiresAt,
	tone = "default",
}: InvitePreviewCardProps) => {
	const isDestructive = tone === "destructive";

	return (
		<View
			className="rounded-xl p-5"
			style={
				isDestructive
					? {
							backgroundColor: destructiveBg,
							borderWidth: 1,
							borderColor: destructiveBorder,
						}
					: {
							backgroundColor: solenneColors.oatLight,
							borderWidth: 1,
							borderColor: solenneColors.oat,
						}
			}
		>
			<View className="flex-row gap-2 flex-wrap mb-3">
				<Badge tone={isDestructive ? "danger" : "success"}>
					{isDestructive ? "Invite issue" : "Invite preview"}
				</Badge>
				{role ? <Badge>{formatInviteRole(role)}</Badge> : null}
			</View>

			<Text className="font-display text-[22px] leading-[28px] text-espresso mb-1">
				{title}
			</Text>
			<Text className="font-body text-[14px] leading-[20px] text-espresso-50">
				{description}
			</Text>

			{householdName || inviterName || expiresAt ? (
				<View className="mt-4 gap-2">
					{householdName ? (
						<View className="flex-row items-center justify-between">
							<Text className="font-body text-[13px] text-espresso-50">
								Household
							</Text>
							<Text className="font-body-medium text-[13px] text-espresso">
								{householdName}
							</Text>
						</View>
					) : null}
					{inviterName ? (
						<View className="flex-row items-center justify-between">
							<Text className="font-body text-[13px] text-espresso-50">
								Invited by
							</Text>
							<Text className="font-body-medium text-[13px] text-espresso">
								{inviterName}
							</Text>
						</View>
					) : null}
					{expiresAt && !isDestructive ? (
						<View className="flex-row items-center justify-between">
							<Text className="font-body text-[13px] text-espresso-50">
								Expires
							</Text>
							<Text className="font-body-medium text-[13px] text-espresso">
								{formatInviteTimestamp(expiresAt)}
							</Text>
						</View>
					) : null}
				</View>
			) : null}
		</View>
	);
};
