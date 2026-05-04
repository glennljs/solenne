import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

import { messageViews, type MessageView } from "./data";

type ChipTone = "pending" | "added" | "dismissed";

export const EmailsListScreen = () => {
	const router = useRouter();

	return (
		<View style={styles.screen}>
			<Text style={listStyles.pageTitle}>Emails</Text>

			<View style={listStyles.sectionHeader}>
				<Feather name="mail" size={18} color={solenneColors.espresso} />
				<Text style={listStyles.sectionTitle}>Ingested emails</Text>
			</View>

			<View style={listStyles.list}>
				{messageViews.map((message) => (
					<EmailCard
						key={message._id}
						message={message}
						onPress={() => router.push(`/emails/${encodeURIComponent(message._id)}`)}
					/>
				))}
			</View>
		</View>
	);
};

type EmailCardProps = {
	message: MessageView;
	onPress: () => void;
};

const EmailCard = ({ message, onPress }: EmailCardProps) => {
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
			style={({ pressed }) => (pressed ? cardStyles.pressed : null)}
		>
			<Card padding="md" style={cardStyles.card}>
				<View style={cardStyles.topRow}>
					<Text style={cardStyles.subject} numberOfLines={1}>
						{subject}
					</Text>
					<Text style={cardStyles.date}>{message.dateLabel}</Text>
				</View>
				<Text style={cardStyles.snippet} numberOfLines={1}>
					{message.snippet}
				</Text>
				{hasChips ? (
					<View style={cardStyles.chipsRow}>
						{message.pendingCount > 0 ? (
							<StatusChip tone="pending" label={`${message.pendingCount} pending`} />
						) : null}
						{message.promotedCount > 0 ? (
							<StatusChip tone="added" label={`${message.promotedCount} added`} />
						) : null}
						{message.dismissedCount > 0 ? (
							<StatusChip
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

type StatusChipProps = {
	tone: ChipTone;
	label: string;
};

const StatusChip = ({ tone, label }: StatusChipProps) => {
	const palette = chipPalette[tone];
	return (
		<View style={[cardStyles.chip, { backgroundColor: palette.background }]}>
			<Text style={[cardStyles.chipText, { color: palette.text }]}>{label}</Text>
		</View>
	);
};

const chipPalette: Record<ChipTone, { background: string; text: string }> = {
	pending: {
		background: mixColor(solenneColors.typePayment, 0.16),
		text: solenneColors.typePayment
	},
	added: {
		background: solenneColors.sageLight,
		text: solenneColors.sageDark
	},
	dismissed: {
		background: solenneColors.oatLight,
		text: solenneColors.espresso50
	}
};

const styles = StyleSheet.create({
	screen: {
		gap: solenneSpacing[4]
	}
});

const listStyles = StyleSheet.create({
	pageTitle: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 30,
		letterSpacing: -0.5,
		lineHeight: 36
	},
	sectionHeader: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingTop: solenneSpacing[1]
	},
	sectionTitle: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 20,
		letterSpacing: -0.2,
		lineHeight: 26
	},
	list: {
		gap: solenneSpacing[3]
	}
});

const cardStyles = StyleSheet.create({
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
	},
	chip: {
		borderRadius: solenneRadii.full,
		paddingHorizontal: 10,
		paddingVertical: 3
	},
	chipText: {
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	}
});
