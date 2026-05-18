import { Feather } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { fontFamilies } from "@/design/fonts";
import { Card } from "@/design/primitives";
import { solenneColors, solenneSpacing } from "@/design/tokens";

import { EmailStatusChip } from "./EmailStatusChip";

export type EmailCardMessage = {
	_id: string;
	status:
		| "received"
		| "processed"
		| "needsReview"
		| "archived"
		| "error"
		| "capped";
	subject?: string | null;
	snippet?: string | null;
	dateLabel: string;
	extractionRun: {
		status: "running" | "completed" | "failed";
		candidateCount: number;
		noExtractionReason?:
			| "no_relevance_found"
			| "no_actionable_items_found"
			| "insufficient_content"
			| "unclear_or_ambiguous"
			| "no_candidates_found"
			| "other";
	} | null;
	isExtractionProcessing: boolean;
	pendingCount: number;
	promotedCount: number;
	dismissedCount: number;
	hasAttachments: boolean;
	attachmentCount: number;
};

type EmailCardProps = {
	message: EmailCardMessage;
	onPress: () => void;
};

export const EmailCard = ({ message, onPress }: EmailCardProps) => {
	const subject = message.subject?.trim() ? message.subject : "(no subject)";
	const hasChips =
		message.isExtractionProcessing ||
		message.pendingCount > 0 ||
		message.promotedCount > 0 ||
		message.dismissedCount > 0 ||
		message.hasAttachments;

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
						{message.isExtractionProcessing ? (
							<EmailStatusChip tone="processing" label="Processing" />
						) : null}
						{message.pendingCount > 0 ? (
							<EmailStatusChip
								tone="pending"
								label={`${message.pendingCount} pending`}
							/>
						) : null}
						{message.promotedCount > 0 ? (
							<EmailStatusChip
								tone="added"
								label={`${message.promotedCount} added`}
							/>
						) : null}
						{message.dismissedCount > 0 ? (
							<EmailStatusChip
								tone="dismissed"
								label={`${message.dismissedCount} dismissed`}
							/>
						) : null}
						{message.hasAttachments ? (
							<View className="items-center flex-row gap-1">
								<Feather
									name="paperclip"
									size={12}
									color={solenneColors.espresso50}
								/>
								<Text
									style={[{ fontFamily: fontFamilies.bodyRegular }]}
									className="text-espresso-50 text-[12px] leading-[16px]"
								>
									{message.attachmentCount}
								</Text>
							</View>
						) : null}
					</View>
				) : null}
			</Card>
		</Pressable>
	);
};
