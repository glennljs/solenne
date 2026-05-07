import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";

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
			style={({ pressed }) => (pressed ? styles.pressed : null)}
		>
			<Card padding="md" style={styles.card}>
				<View style={styles.topRow}>
					<Text style={styles.subject} numberOfLines={1}>
						{subject}
					</Text>
					<Text style={styles.date}>{message.dateLabel}</Text>
				</View>
				<Text style={styles.snippet} numberOfLines={1}>
					{message.snippet}
				</Text>
				{hasChips ? (
					<View style={styles.chipsRow}>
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

const styles = StyleSheet.create({
	card: {
		gap: solenneSpacing[2]
	},
	pressed: {
		opacity: 0.7
	},
	topRow: {
		alignItems: "baseline",
		flexDirection: "row",
		gap: solenneSpacing[3],
		justifyContent: "space-between"
	},
	subject: {
		color: solenneColors.espresso,
		flex: 1,
		flexShrink: 1,
		fontFamily: fontFamilies.displayBold,
		fontSize: 17,
		letterSpacing: -0.2,
		lineHeight: 22
	},
	date: {
		color: solenneColors.espresso50,
		flexShrink: 0,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	},
	snippet: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 14,
		lineHeight: 20
	},
	chipsRow: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: solenneSpacing[2],
		marginTop: 2
	}
});
