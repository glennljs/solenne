import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import {
	mixColor,
	solenneColors,
	solenneRadii,
	solenneSpacing
} from "@/design/tokens";

import { findMessageView, formatFullDate } from "./data";
import { EmailCandidatesSection } from "./EmailCandidatesSection";

type EmailDetailScreenProps = {
	messageId: string;
};

export const EmailDetailScreen = ({ messageId }: EmailDetailScreenProps) => {
	const message = findMessageView(messageId);

	if (!message) {
		return (
			<View style={styles.screen}>
				<Text style={detailStyles.emptyText}>Email not found.</Text>
			</View>
		);
	}

	const subject = message.subject?.trim() ? message.subject : "(no subject)";

	return (
		<View style={styles.screen}>
			<Stack.Screen options={{ title: subject }} />
			<View style={detailStyles.headerBlock}>
				<Text style={detailStyles.subject}>{subject}</Text>
				<View style={detailStyles.senderRow}>
					{message.fromName ? (
						<Text style={detailStyles.fromName}>{message.fromName}</Text>
					) : null}
					<Text style={detailStyles.metaDot}>·</Text>
					<Text style={detailStyles.metaText}>{formatFullDate(message.receivedAt)}</Text>
				</View>
				<Text style={detailStyles.fromAddress} numberOfLines={1}>
					{message.fromAddress}
				</Text>
			</View>

			{message.hasAttachments ? (
				<View style={detailStyles.attachmentBox}>
					<Feather name="paperclip" size={13} color={solenneColors.espresso50} />
					<Text style={detailStyles.attachmentLabel}>
						{message.attachmentCount} attachment
						{message.attachmentCount === 1 ? "" : "s"}
					</Text>
					{message.attachmentNames.length > 0 ? (
						<Text style={detailStyles.attachmentFiles} numberOfLines={1}>
							{message.attachmentNames.join(", ")}
						</Text>
					) : null}
				</View>
			) : null}

			{message.contentTruncated ? (
				<View style={detailStyles.truncatedBox}>
					<Text style={detailStyles.truncatedText}>
						This email was truncated during ingestion — the body shown below may be
						incomplete.
					</Text>
				</View>
			) : null}

			<Card padding="lg" style={detailStyles.bodyCard}>
				<Text style={detailStyles.bodyText}>{message.normalizedText}</Text>
			</Card>

			<EmailCandidatesSection candidates={message.candidates} />
		</View>
	);
};

const styles = StyleSheet.create({
	screen: {
		gap: solenneSpacing[4]
	}
});

const detailStyles = StyleSheet.create({
	headerBlock: {
		gap: 4
	},
	subject: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 24,
		letterSpacing: -0.3,
		lineHeight: 30
	},
	senderRow: {
		alignItems: "baseline",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: solenneSpacing[1],
		marginTop: solenneSpacing[2]
	},
	fromName: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 14,
		lineHeight: 20
	},
	metaDot: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	},
	metaText: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	},
	fromAddress: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.monoRegular,
		fontSize: 12,
		lineHeight: 16
	},
	attachmentBox: {
		alignItems: "center",
		backgroundColor: mixColor(solenneColors.oat, 0.4),
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		flexDirection: "row",
		flexWrap: "wrap",
		gap: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[2]
	},
	attachmentLabel: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	},
	attachmentFiles: {
		color: solenneColors.espresso50,
		flexShrink: 1,
		fontFamily: fontFamilies.monoRegular,
		fontSize: 11,
		lineHeight: 16
	},
	truncatedBox: {
		backgroundColor: mixColor(solenneColors.typePayment, 0.1),
		borderColor: mixColor(solenneColors.typePayment, 0.32),
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[2]
	},
	truncatedText: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16
	},
	bodyCard: {
		gap: solenneSpacing[3]
	},
	bodyText: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 15,
		lineHeight: 24
	},
	emptyText: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	}
});
