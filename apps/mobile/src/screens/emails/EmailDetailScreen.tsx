import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { Text, View } from "react-native";

import { Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneSpacing } from "@/design/tokens";

import { findMessageView, formatFullDate } from "./data";
import { EmailCandidatesSection } from "./EmailCandidatesSection";

type EmailDetailScreenProps = {
	messageId: string;
};

export const EmailDetailScreen = ({ messageId }: EmailDetailScreenProps) => {
	const message = findMessageView(messageId);

	if (!message) {
		return (
			<View className="gap-4">
				<Text style={[{ fontFamily: fontFamilies.bodyRegular }]} className="text-espresso-50 text-[13px] leading-[18px]">
					Email not found.
				</Text>
			</View>
		);
	}

	const subject = message.subject?.trim() ? message.subject : "(no subject)";

	return (
		<View className="gap-4">
			<Stack.Screen options={{ title: subject }} />
			<View style={{ gap: 4 }}>
				<Text
					style={[{ fontFamily: fontFamilies.displayBold }]}
					className="text-espresso text-[24px] tracking-[-0.3px] leading-[30px]"
				>
					{subject}
				</Text>
				<View
					className="flex-row flex-wrap gap-1"
					style={{ alignItems: "baseline", marginTop: solenneSpacing[2] }}
				>
					{message.fromName ? (
						<Text
							style={[{ fontFamily: fontFamilies.bodyBold }]}
							className="text-espresso text-[14px] leading-[20px]"
						>
							{message.fromName}
						</Text>
					) : null}
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-50 text-[13px] leading-[18px]"
					>
						·
					</Text>
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-50 text-[13px] leading-[18px]"
					>
						{formatFullDate(message.receivedAt)}
					</Text>
				</View>
				<Text
					style={[{ fontFamily: fontFamilies.monoRegular }]}
					className="text-espresso-50 text-[12px] leading-[16px]"
					numberOfLines={1}
				>
					{message.fromAddress}
				</Text>
			</View>

			{message.hasAttachments ? (
				<View
					className="items-center rounded-lg border flex-row flex-wrap gap-2 px-3 py-2"
					style={{
						backgroundColor: mixColor(solenneColors.oat, 0.4),
						borderColor: solenneColors.oat
					}}
				>
					<Feather name="paperclip" size={13} color={solenneColors.espresso50} />
					<Text
						style={[{ fontFamily: fontFamilies.bodyMedium }]}
						className="text-espresso-75 text-[12px] leading-[16px]"
					>
						{message.attachmentCount} attachment
						{message.attachmentCount === 1 ? "" : "s"}
					</Text>
					{message.attachmentNames.length > 0 ? (
						<Text
							style={[{ fontFamily: fontFamilies.monoRegular }]}
							className="text-espresso-50 shrink text-[11px] leading-[16px]"
							numberOfLines={1}
						>
							{message.attachmentNames.join(", ")}
						</Text>
					) : null}
				</View>
			) : null}

			{message.contentTruncated ? (
				<View
					className="rounded-lg border px-3 py-2"
					style={{
						backgroundColor: mixColor(solenneColors.typePayment, 0.1),
						borderColor: mixColor(solenneColors.typePayment, 0.32)
					}}
				>
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-75 text-[12px] leading-[16px]"
					>
						This email was truncated during ingestion — the body shown below may be
						incomplete.
					</Text>
				</View>
			) : null}

			<Card padding="lg" style={{ gap: solenneSpacing[3] }}>
				<Text
					style={[{ fontFamily: fontFamilies.bodyRegular }]}
					className="text-espresso-75 text-[15px] leading-[24px]"
				>
					{message.normalizedText}
				</Text>
			</Card>

			<EmailCandidatesSection candidates={message.candidates} />
		</View>
	);
};
