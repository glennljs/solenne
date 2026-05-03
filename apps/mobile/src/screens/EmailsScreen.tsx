import { Feather } from "@expo/vector-icons";
import { Fragment, useState } from "react";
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
	demoCandidates,
	demoMessages,
	type DemoCandidate,
	type DemoMessage
} from "@/demo/demoData";

type CandidateView = DemoCandidate & {
	confidencePct: number;
};

type MessageView = DemoMessage & {
	dateLabel: string;
	candidates: CandidateView[];
	pendingCount: number;
	promotedCount: number;
	dismissedCount: number;
	toAddresses: string[];
	attachmentNames: string[];
};

const NOW = new Date("2026-05-01T09:00:00+08:00").getTime();
const DAY = 24 * 60 * 60 * 1000;

const extraMessages: DemoMessage[] = [
	{
		_id: "messages:utility-bill",
		attachmentCount: 1,
		contentTruncated: false,
		fromAddress: "billing@cityutilities.test",
		fromName: "City Utilities",
		hasAttachments: true,
		normalizedText:
			"Your April utility statement is ready. Total due is $186.40 by May 12. Autopay is not enabled on this account.",
		receivedAt: NOW - DAY - 3 * 60 * 60 * 1000,
		snippet: "Hi there, your April statement is ready — total $186.40 due May 12.",
		status: "needsReview",
		subject: "Your April utility statement"
	},
	{
		_id: "messages:swim-meet",
		attachmentCount: 0,
		contentTruncated: false,
		fromAddress: "coach.lin@aquaticsclub.test",
		fromName: "Coach Lin",
		hasAttachments: false,
		normalizedText:
			"Quick reminder that the regional meet is on Saturday at 8 AM at Riverside Pool. Please RSVP by Wednesday and bring two towels and a packed lunch.",
		receivedAt: NOW - 2 * DAY,
		snippet: "Quick reminder — regional meet Saturday 8 AM, please RSVP by Wednesday.",
		status: "processed",
		subject: "Saturday meet — please RSVP"
	},
	{
		_id: "messages:newsletter",
		attachmentCount: 0,
		contentTruncated: false,
		fromAddress: "hello@neighborhood.test",
		fromName: "Neighborhood Weekly",
		hasAttachments: false,
		normalizedText:
			"This week in the neighborhood: spring market on Sunday, library hours change, and a reminder that street sweeping resumes Tuesday.",
		receivedAt: NOW - 3 * DAY,
		snippet: "This week: spring market Sunday, library hours change, sweeping Tuesday.",
		status: "processed",
		subject: "Neighborhood Weekly — May 1"
	}
];

const extraCandidates: DemoCandidate[] = [
	{
		_id: "extractionCandidates:utility-pay",
		confidenceScore: 0.94,
		dueAt: NOW + 11 * DAY,
		evidenceText: "Total due is $186.40 by May 12",
		itemType: "payment",
		messageId: "messages:utility-bill",
		requiresReview: true,
		status: "pendingReview",
		summary: "Pay April utility statement of $186.40 before May 12.",
		title: "Pay utility bill — $186.40"
	},
	{
		_id: "extractionCandidates:swim-rsvp",
		confidenceScore: 0.88,
		dueAt: NOW + 2 * DAY,
		evidenceText: "Please RSVP by Wednesday",
		itemType: "deadline",
		messageId: "messages:swim-meet",
		requiresReview: false,
		status: "promoted",
		summary: "RSVP to Coach Lin for Saturday's regional meet.",
		title: "RSVP swim meet"
	},
	{
		_id: "extractionCandidates:swim-bring",
		confidenceScore: 0.82,
		dueAt: NOW + 5 * DAY,
		evidenceText: "bring two towels and a packed lunch",
		itemType: "bring",
		messageId: "messages:swim-meet",
		requiresReview: false,
		status: "promoted",
		summary: "Pack two towels and a lunch for Saturday's meet.",
		title: "Pack towels & lunch for meet"
	},
	{
		_id: "extractionCandidates:swim-event",
		confidenceScore: 0.74,
		evidenceText: "regional meet is on Saturday at 8 AM at Riverside Pool",
		itemType: "event",
		messageId: "messages:swim-meet",
		requiresReview: true,
		status: "dismissed",
		summary: "Regional swim meet at Riverside Pool, Saturday 8 AM.",
		title: "Regional swim meet"
	}
];

const allMessages: DemoMessage[] = [...demoMessages, ...extraMessages];
const allCandidates: DemoCandidate[] = [...demoCandidates, ...extraCandidates];

const ATTACHMENT_NAMES_BY_MESSAGE: Record<string, string[]> = {
	"messages:school-form": ["camp-permission.pdf"],
	"messages:utility-bill": ["statement-april.pdf"]
};

const TO_ADDRESSES_BY_MESSAGE: Record<string, string[]> = {
	"messages:school-form": ["riverbend-4f2@inbound.solenne.app"],
	"messages:utility-bill": ["riverbend-4f2@inbound.solenne.app"],
	"messages:dentist": ["riverbend-4f2@inbound.solenne.app"],
	"messages:groceries": ["riverbend-4f2@inbound.solenne.app"],
	"messages:swim-meet": ["riverbend-4f2@inbound.solenne.app"],
	"messages:newsletter": ["riverbend-4f2@inbound.solenne.app"]
};

const formatShortDate = (timestamp: number) =>
	new Date(timestamp).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric"
	});

const formatFullDate = (timestamp: number) =>
	new Date(timestamp).toLocaleString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit"
	});

const buildView = (message: DemoMessage): MessageView => {
	const candidates = allCandidates
		.filter((candidate) => candidate.messageId === message._id)
		.map<CandidateView>((candidate) => ({
			...candidate,
			confidencePct: Math.round(candidate.confidenceScore * 100)
		}));
	let pendingCount = 0;
	let promotedCount = 0;
	let dismissedCount = 0;
	for (const candidate of candidates) {
		if (candidate.status === "pendingReview") pendingCount += 1;
		else if (candidate.status === "promoted") promotedCount += 1;
		else dismissedCount += 1;
	}
	return {
		...message,
		dateLabel: formatShortDate(message.receivedAt),
		candidates,
		pendingCount,
		promotedCount,
		dismissedCount,
		toAddresses: TO_ADDRESSES_BY_MESSAGE[message._id] ?? [],
		attachmentNames: ATTACHMENT_NAMES_BY_MESSAGE[message._id] ?? []
	};
};

const messageViews: MessageView[] = allMessages
	.map(buildView)
	.sort((a, b) => b.receivedAt - a.receivedAt);

export const EmailsScreen = () => {
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const selected = selectedId
		? messageViews.find((message) => message._id === selectedId) ?? null
		: null;

	if (selected) {
		return <EmailDetailView message={selected} onBack={() => setSelectedId(null)} />;
	}

	return <EmailListView onSelect={setSelectedId} />;
};

type EmailListViewProps = {
	onSelect: (messageId: string) => void;
};

const EmailListView = ({ onSelect }: EmailListViewProps) => (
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
					onPress={() => onSelect(message._id)}
				/>
			))}
		</View>
	</View>
);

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

type ChipTone = "pending" | "added" | "dismissed";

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

type EmailDetailViewProps = {
	message: MessageView;
	onBack: () => void;
};

const EmailDetailView = ({ message, onBack }: EmailDetailViewProps) => {
	const subject = message.subject?.trim() ? message.subject : "(no subject)";

	return (
		<View style={styles.screen}>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel="Back to emails"
				onPress={onBack}
				style={({ pressed }) => [
					detailStyles.backButton,
					pressed ? detailStyles.backButtonPressed : null
				]}
				hitSlop={8}
			>
				<Feather name="chevron-left" size={18} color={solenneColors.espresso75} />
				<Text style={detailStyles.backText}>Emails</Text>
			</Pressable>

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
	candidates: CandidateView[];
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
		borderRadius: 999,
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
	backButton: {
		alignItems: "center",
		alignSelf: "flex-start",
		flexDirection: "row",
		gap: 2,
		marginLeft: -6,
		paddingHorizontal: 4,
		paddingVertical: 4
	},
	backButtonPressed: {
		opacity: 0.6
	},
	backText: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 15,
		lineHeight: 20
	},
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
		borderRadius: 999,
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
