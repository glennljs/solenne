import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { Fragment } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card, IconButton, TypeBadge } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import {
	mixColor,
	solenneColors,
	solenneRadii,
	solenneSpacing
} from "@/design/tokens";

import {
	findMessageView,
	formatFullDate,
	type CandidateView,
	type MessageView
} from "./data";

type ChipTone = "pending" | "added" | "dismissed";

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

			<CandidatesSection candidates={message.candidates} />
		</View>
	);
};

type CandidatesSectionProps = {
	candidates: MessageView["candidates"];
};

const CandidatesSection = ({ candidates }: CandidatesSectionProps) => {
	if (candidates.length === 0) {
		return (
			<View style={detailStyles.emptyCandidates}>
				<Text style={detailStyles.emptyText}>
					Solenne didn't find anything actionable in this email.
				</Text>
				<Pressable
					accessibilityRole="button"
					style={({ pressed }) => [
						detailStyles.feedbackButton,
						pressed ? detailStyles.feedbackPressed : null
					]}
				>
					<Feather name="flag" size={12} color={solenneColors.espresso75} />
					<Text style={detailStyles.feedbackText}>Solenne missed something</Text>
				</Pressable>
			</View>
		);
	}

	const pendingCount = candidates.filter((c) => c.status === "pendingReview").length;
	const headerLabel =
		pendingCount > 0
			? `Review ${pendingCount} item${pendingCount === 1 ? "" : "s"}`
			: "Extracted items";

	return (
		<View>
			<View style={candidateStyles.sectionHeader}>
				<Text style={candidateStyles.sectionLabel}>{headerLabel}</Text>
			</View>
			<Card padding="none" style={candidateStyles.card}>
				{candidates.map((candidate, index) => (
					<Fragment key={candidate._id}>
						{index > 0 ? <View style={candidateStyles.divider} /> : null}
						<CandidateRow candidate={candidate} />
					</Fragment>
				))}
			</Card>
		</View>
	);
};

type CandidateRowProps = {
	candidate: CandidateView;
};

const CandidateRow = ({ candidate }: CandidateRowProps) => {
	const isPending = candidate.status === "pendingReview";
	const statusMeta =
		candidate.status === "promoted"
			? { label: "Added", tone: "added" as const }
			: candidate.status === "dismissed"
				? { label: "Dismissed", tone: "dismissed" as const }
				: null;

	return (
		<View style={candidateStyles.row}>
			<View style={candidateStyles.rowMain}>
				<View style={candidateStyles.metaRow}>
					<TypeBadge itemType={candidate.itemType} />
					{statusMeta ? <StatusChip tone={statusMeta.tone} label={statusMeta.label} /> : null}
				</View>
				<Text style={candidateStyles.title}>{candidate.title}</Text>
				{candidate.summary ? (
					<Text style={candidateStyles.summary}>{candidate.summary}</Text>
				) : null}
			</View>
			{isPending ? (
				<View style={candidateStyles.actions}>
					<IconButton size="sm" variant="outline" accessibilityLabel="Add to calendar">
						<Feather name="check" size={15} color={solenneColors.sageDark} />
					</IconButton>
					<IconButton size="sm" variant="ghost" accessibilityLabel="Dismiss">
						<Feather name="x" size={15} color={solenneColors.espresso50} />
					</IconButton>
				</View>
			) : null}
		</View>
	);
};

type StatusChipProps = {
	tone: ChipTone;
	label: string;
};

const StatusChip = ({ tone, label }: StatusChipProps) => {
	const palette = chipPalette[tone];
	return (
		<View style={[chipStyles.chip, { backgroundColor: palette.background }]}>
			<Text style={[chipStyles.chipText, { color: palette.text }]}>{label}</Text>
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

const chipStyles = StyleSheet.create({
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
	emptyCandidates: {
		borderColor: mixColor(solenneColors.stone, 0.5),
		borderRadius: solenneRadii.lg,
		borderStyle: "dashed",
		borderWidth: 1,
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[4]
	},
	emptyText: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	},
	feedbackButton: {
		alignItems: "center",
		alignSelf: "flex-start",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.full,
		borderWidth: 1,
		flexDirection: "row",
		gap: 6,
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: 6
	},
	feedbackPressed: {
		opacity: 0.7
	},
	feedbackText: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	}
});

const candidateStyles = StyleSheet.create({
	sectionHeader: {
		paddingBottom: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[1]
	},
	sectionLabel: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 11,
		letterSpacing: 1.4,
		textTransform: "uppercase"
	},
	card: {
		overflow: "hidden"
	},
	divider: {
		backgroundColor: solenneColors.oat,
		height: StyleSheet.hairlineWidth,
		marginHorizontal: solenneSpacing[4]
	},
	row: {
		alignItems: "flex-start",
		flexDirection: "row",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[4]
	},
	rowMain: {
		flex: 1,
		flexShrink: 1,
		gap: solenneSpacing[2]
	},
	metaRow: {
		alignItems: "center",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: solenneSpacing[2]
	},
	title: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 14,
		lineHeight: 20
	},
	summary: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 19
	},
	actions: {
		alignItems: "center",
		flexDirection: "row",
		flexShrink: 0,
		gap: 6,
		paddingTop: 4
	}
});
