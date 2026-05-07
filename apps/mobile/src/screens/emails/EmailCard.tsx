import { Pressable, Text, View } from "react-native";

import { Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { solenneSpacing } from "@/design/tokens";

import type { MessageView } from "./data";
import { EmailStatusChip } from "./EmailStatusChip";

type EmailCardProps = {
	message: MessageView;
	onPress: () => void;
};

export const EmailCard = ({ message, onPress }: EmailCardProps) => {
	const subject = message.subject?.trim() ? message.subject : "(no subject)";
	const hasChips =
		message.pendingCount > 0 ||
		message.promotedCount > 0 ||
		message.dismissedCount > 0;

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={subject}
			onPress={onPress}
			className="active:opacity-70"
		>
			<Card padding="md" style={{ gap: solenneSpacing[2] }}>
				<View className="flex-row gap-3" style={{ alignItems: "baseline" }}>
					<Text
						style={[{ fontFamily: fontFamilies.displayBold }]}
						className="text-espresso flex-1 shrink text-[17px] tracking-[-0.2px] leading-[22px]"
						numberOfLines={1}
					>
						{subject}
					</Text>
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-50 shrink-0 text-[13px] leading-[18px]"
					>
						{message.dateLabel}
					</Text>
				</View>
				<Text
					style={[{ fontFamily: fontFamilies.bodyRegular }]}
					className="text-espresso-75 text-[14px] leading-[20px]"
					numberOfLines={1}
				>
					{message.snippet}
				</Text>
				{hasChips ? (
					<View className="flex-row flex-wrap gap-2" style={{ marginTop: 2 }}>
						{message.pendingCount > 0 ? (
							<EmailStatusChip tone="pending" label={`${message.pendingCount} pending`} />
						) : null}
						{message.promotedCount > 0 ? (
							<EmailStatusChip tone="added" label={`${message.promotedCount} added`} />
						) : null}
						{message.dismissedCount > 0 ? (
							<EmailStatusChip
								tone="dismissed"
								label={`${message.dismissedCount} dismissed`}
							/>
						) : null}
					</View>
				) : null}
			</Card>
		</Pressable>
	);
};
