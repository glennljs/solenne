import { Feather } from "@expo/vector-icons";
import { Children, Fragment, type ComponentProps, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card, TypeBadge, type TypeBadgeItemType } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";
import {
	demoCandidates,
	demoItems,
	demoMessages,
	demoSource,
	demoUser,
	type DemoCandidate,
	type DemoItem
} from "@/demo/demoData";

type FeatherIconName = ComponentProps<typeof Feather>["name"];

const NOW = new Date("2026-05-01T09:00:00+08:00").getTime();
const DAY = 24 * 60 * 60 * 1000;
const UPCOMING_WINDOW_DAYS = 7;

const FIRST_NAME_BY_USER_ID: Record<string, string> = {
	"users:olivia": "Olivia",
	"users:marcus": "Marcus"
};

type SectionTone = "alert" | "neutral" | "muted";

type GroupedItems = {
	overdue: DemoItem[];
	dueSoon: DemoItem[];
	upcoming: DemoItem[];
	waiting: DemoItem[];
};

const groupDemoItems = (items: DemoItem[]): GroupedItems => {
	const dueSoonEnd = NOW + UPCOMING_WINDOW_DAYS * DAY;
	const groups: GroupedItems = { overdue: [], dueSoon: [], upcoming: [], waiting: [] };
	for (const item of items) {
		if (item.status === "waiting") {
			groups.waiting.push(item);
			continue;
		}
		if (item.status !== "active" && item.status !== "new") continue;
		if (item.dueAt !== undefined) {
			if (item.dueAt < NOW) groups.overdue.push(item);
			else if (item.dueAt <= dueSoonEnd) groups.dueSoon.push(item);
			continue;
		}
		if (item.startAt !== undefined && item.startAt >= NOW && item.startAt <= dueSoonEnd) {
			groups.upcoming.push(item);
		}
	}
	return groups;
};

const formatRelativeDay = (timestamp: number): string => {
	const startOfToday = new Date(NOW);
	startOfToday.setHours(0, 0, 0, 0);
	const startOfTarget = new Date(timestamp);
	startOfTarget.setHours(0, 0, 0, 0);
	const diff = Math.round((startOfTarget.getTime() - startOfToday.getTime()) / DAY);
	if (diff === 0) return "Today";
	if (diff === 1) return "Tomorrow";
	if (diff === -1) return "Yesterday";
	if (diff > 1 && diff <= 6) {
		return new Date(timestamp).toLocaleDateString("en-US", { weekday: "long" });
	}
	return new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const formatTime = (timestamp: number) =>
	new Date(timestamp).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit"
	});

const daysOverdue = (timestamp: number) =>
	Math.max(1, Math.ceil((NOW - timestamp) / DAY));

const messagesById = new Map(demoMessages.map((message) => [message._id, message]));

export const InboxScreen = () => {
	const groups = groupDemoItems(demoItems);
	const hasCandidates = demoCandidates.length > 0;

	return (
		<View style={styles.screen}>
			<View style={styles.header}>
				<Text style={typography.eyebrow}>Today</Text>
				<Text style={typography.title}>Inbox</Text>
			</View>

			<ForwardingHint address={demoSource.forwardingAddress} />

			{hasCandidates ? (
				<>
					<FirstCandidateBanner firstName={demoUser.name.split(" ")[0]} />
					<CandidateSection candidates={demoCandidates} />
				</>
			) : null}

			<InboxSection
				title="Overdue"
				count={groups.overdue.length}
				tone="alert"
				icon="alert-triangle"
				emptyMessage="Nothing overdue."
			>
				{groups.overdue.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						meta={
							<>
								<RowMeta
									icon="calendar"
									tone="alert"
									label={formatRelativeDay(item.dueAt!)}
								/>
								<RowMeta
									icon="alert-circle"
									tone="alert"
									label={`${daysOverdue(item.dueAt!)}d overdue`}
								/>
							</>
						}
						actions={[
							{ key: "done", icon: "check", label: "Mark done", tone: "success" },
							{ key: "waiting", icon: "pause-circle", label: "Move to waiting" }
						]}
					/>
				))}
			</InboxSection>

			<InboxSection
				title="Due soon"
				count={groups.dueSoon.length}
				tone="neutral"
				icon="clock"
				emptyMessage="No deadlines coming up."
			>
				{groups.dueSoon.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						meta={<RowMeta icon="calendar" label={formatRelativeDay(item.dueAt!)} />}
						actions={[
							{ key: "done", icon: "check", label: "Mark done", tone: "success" },
							{ key: "waiting", icon: "pause-circle", label: "Move to waiting" }
						]}
					/>
				))}
			</InboxSection>

			<InboxSection
				title="Upcoming events"
				count={groups.upcoming.length}
				tone="neutral"
				icon="calendar"
				emptyMessage="No events coming up."
			>
				{groups.upcoming.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						meta={<UpcomingEventMeta item={item} />}
					/>
				))}
			</InboxSection>

			<InboxSection
				title="Waiting on"
				count={groups.waiting.length}
				tone="muted"
				icon="pause-circle"
				emptyMessage="Nothing blocked right now."
			>
				{groups.waiting.map((item) => {
					const ownerLabel = item.ownerUserId
						? FIRST_NAME_BY_USER_ID[item.ownerUserId]
						: undefined;
					return (
						<InboxItemRow
							key={item._id}
							item={item}
							hideAssignee
							meta={
								<RowMeta
									icon="pause-circle"
									label={ownerLabel ? `Waiting on ${ownerLabel}` : "Blocked"}
								/>
							}
							actions={[{ key: "reopen", icon: "rotate-ccw", label: "Reopen" }]}
						/>
					);
				})}
			</InboxSection>
		</View>
	);
};

type ForwardingHintProps = {
	address: string;
};

const ForwardingHint = ({ address }: ForwardingHintProps) => (
	<View style={forwardingStyles.card}>
		<View style={forwardingStyles.left}>
			<Text style={forwardingStyles.eyebrow}>Forward emails to</Text>
			<Text style={forwardingStyles.address} numberOfLines={1} ellipsizeMode="middle">
				{address}
			</Text>
		</View>
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={`Copy forwarding address ${address}`}
			style={forwardingStyles.copyButton}
		>
			<Feather name="copy" size={14} color={solenneColors.sageDark} />
			<Text style={forwardingStyles.copyText}>Copy</Text>
		</Pressable>
	</View>
);

type FirstCandidateBannerProps = {
	firstName: string;
};

const FirstCandidateBanner = ({ firstName }: FirstCandidateBannerProps) => (
	<View style={bannerStyles.banner}>
		<Feather name="mail" size={16} color={solenneColors.sageDark} />
		<View style={bannerStyles.copy}>
			<Text style={bannerStyles.title}>First review is ready</Text>
			<Text style={bannerStyles.body}>
				Approve the school form to keep {firstName}'s week current.
			</Text>
		</View>
	</View>
);

type CandidateSectionProps = {
	candidates: DemoCandidate[];
};

const CandidateSection = ({ candidates }: CandidateSectionProps) => (
	<View testID="tour-candidate-queue">
		<SectionEyebrow
			title="Review queue"
			count={candidates.length}
			tone="neutral"
			icon="inbox"
		/>
		<Card padding="none" style={styles.listCard}>
			{candidates.map((candidate, index) => (
				<Fragment key={candidate._id}>
					{index > 0 ? <View style={styles.rowDivider} /> : null}
					<CandidateRow candidate={candidate} />
				</Fragment>
			))}
		</Card>
	</View>
);

type CandidateRowProps = {
	candidate: DemoCandidate;
};

const CandidateRow = ({ candidate }: CandidateRowProps) => {
	const message = messagesById.get(candidate.messageId);
	const sender = message?.fromName ?? message?.fromAddress ?? "Email";
	const dateLabel = candidate.dueAt ? formatRelativeDay(candidate.dueAt) : null;

	return (
		<View style={rowStyles.row}>
			<View
				style={[styles.typeDot, { backgroundColor: getTypeDotColor(candidate.itemType) }]}
			/>
			<Pressable accessibilityRole="button" style={rowStyles.body}>
				<View style={rowStyles.titleLine}>
					<Text style={rowStyles.title} numberOfLines={1}>
						{candidate.title}
					</Text>
					<TypeBadge itemType={candidate.itemType} />
				</View>
				<View style={rowStyles.metaLine}>
					<RowMeta icon="mail" label={sender} />
					{dateLabel ? <RowMeta icon="calendar" label={dateLabel} /> : null}
				</View>
			</Pressable>
			<View style={rowStyles.actions}>
				<QuickActionButton icon="check" label="Approve" tone="success" />
				<QuickActionButton icon="x" label="Dismiss" />
			</View>
		</View>
	);
};

type InboxSectionProps = {
	title: string;
	count: number;
	tone: SectionTone;
	icon: FeatherIconName;
	emptyMessage: string;
	children: ReactNode;
};

const InboxSection = ({ title, count, tone, icon, emptyMessage, children }: InboxSectionProps) => {
	const items = Children.toArray(children);
	const hasItems = items.length > 0;

	return (
		<View>
			<SectionEyebrow title={title} count={count} tone={tone} icon={icon} />
			{hasItems ? (
				<Card padding="none" style={styles.listCard}>
					{items.map((child, index) => (
						<Fragment key={index}>
							{index > 0 ? <View style={styles.rowDivider} /> : null}
							{child}
						</Fragment>
					))}
				</Card>
			) : (
				<View style={styles.emptyState}>
					<Text style={styles.emptyText}>{emptyMessage}</Text>
				</View>
			)}
		</View>
	);
};

type SectionEyebrowProps = {
	title: string;
	count: number;
	tone: SectionTone;
	icon: FeatherIconName;
};

const SectionEyebrow = ({ title, count, tone, icon }: SectionEyebrowProps) => {
	const palette = sectionTonePalette[tone];
	return (
		<View style={eyebrowStyles.row}>
			<Feather name={icon} size={13} color={palette.icon} />
			<Text style={[eyebrowStyles.title, { color: palette.title }]}>{title}</Text>
			<View style={[eyebrowStyles.countPill, { backgroundColor: palette.countBg }]}>
				<Text style={[eyebrowStyles.countText, { color: palette.countText }]}>
					{count}
				</Text>
			</View>
		</View>
	);
};

type QuickAction = {
	key: string;
	icon: FeatherIconName;
	label: string;
	tone?: "neutral" | "success";
};

type InboxItemRowProps = {
	item: DemoItem;
	meta: ReactNode;
	actions?: QuickAction[];
	hideAssignee?: boolean;
};

const InboxItemRow = ({ item, meta, actions, hideAssignee = false }: InboxItemRowProps) => {
	const isMine = item.ownerUserId === demoUser._id;
	const ownerLabel = item.ownerUserId ? FIRST_NAME_BY_USER_ID[item.ownerUserId] : undefined;
	const showAssignee = !hideAssignee && (isMine || ownerLabel !== undefined);

	return (
		<View style={rowStyles.row}>
			<View style={[styles.typeDot, { backgroundColor: getTypeDotColor(item.type) }]} />
			<Pressable accessibilityRole="button" style={rowStyles.body}>
				<Text style={rowStyles.title} numberOfLines={1}>
					{item.title}
				</Text>
				<View style={rowStyles.metaLine}>{meta}</View>
			</Pressable>
			<View style={rowStyles.trailing}>
				{showAssignee ? (
					<View
						style={[
							rowStyles.assigneePill,
							isMine ? rowStyles.assigneeMine : rowStyles.assigneeOther
						]}
					>
						<Text
							style={[
								rowStyles.assigneeText,
								isMine ? rowStyles.assigneeMineText : rowStyles.assigneeOtherText
							]}
						>
							{isMine ? "You" : ownerLabel}
						</Text>
					</View>
				) : null}
				{actions && actions.length > 0 ? (
					<View style={rowStyles.actions}>
						{actions.map((action) => (
							<QuickActionButton
								key={action.key}
								icon={action.icon}
								label={action.label}
								tone={action.tone}
							/>
						))}
					</View>
				) : null}
			</View>
		</View>
	);
};

type QuickActionButtonProps = {
	icon: FeatherIconName;
	label: string;
	tone?: "neutral" | "success";
};

const QuickActionButton = ({ icon, label, tone = "neutral" }: QuickActionButtonProps) => {
	const color = tone === "success" ? solenneColors.sage : solenneColors.espresso50;
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			style={rowStyles.actionButton}
		>
			<Feather name={icon} size={15} color={color} />
		</Pressable>
	);
};

type RowMetaProps = {
	icon: FeatherIconName;
	label: string;
	tone?: "muted" | "alert";
};

const RowMeta = ({ icon, label, tone = "muted" }: RowMetaProps) => {
	const color = tone === "alert" ? solenneColors.typeDeadline : solenneColors.espresso50;
	return (
		<View style={rowStyles.metaItem}>
			<Feather name={icon} size={11} color={color} />
			<Text style={[rowStyles.metaText, { color }]} numberOfLines={1}>
				{label}
			</Text>
		</View>
	);
};

const UpcomingEventMeta = ({ item }: { item: DemoItem }) => {
	if (item.startAt === undefined) {
		return <RowMeta icon="calendar" label="Any time" />;
	}
	const day = formatRelativeDay(item.startAt);
	const timeLabel = item.allDay ? "All day" : formatTime(item.startAt);
	return (
		<>
			<RowMeta icon="calendar" label={day} />
			<RowMeta icon="clock" label={timeLabel} />
		</>
	);
};

const sectionTonePalette: Record<
	SectionTone,
	{ icon: string; title: string; countBg: string; countText: string }
> = {
	alert: {
		icon: solenneColors.typeDeadline,
		title: solenneColors.espresso,
		countBg: mixColor(solenneColors.typeDeadline, 0.14),
		countText: solenneColors.typeDeadline
	},
	neutral: {
		icon: solenneColors.espresso50,
		title: solenneColors.espresso,
		countBg: solenneColors.oatLight,
		countText: solenneColors.espresso75
	},
	muted: {
		icon: solenneColors.espresso50,
		title: solenneColors.espresso75,
		countBg: solenneColors.oat,
		countText: solenneColors.espresso50
	}
};

const typeDotColors: Record<TypeBadgeItemType, string> = {
	task: solenneColors.typeTask,
	event: solenneColors.typeEvent,
	deadline: solenneColors.typeDeadline,
	payment: solenneColors.typePayment,
	form: solenneColors.typeForm,
	pickup: solenneColors.typePickup,
	bring: solenneColors.typeBring,
	fyi: solenneColors.typeFyi,
	other: solenneColors.stone
};

const getTypeDotColor = (type: TypeBadgeItemType) => typeDotColors[type];

const styles = StyleSheet.create({
	screen: {
		gap: solenneSpacing[5]
	},
	header: {
		gap: solenneSpacing[1]
	},
	listCard: {
		overflow: "hidden",
		paddingVertical: solenneSpacing[1]
	},
	rowDivider: {
		backgroundColor: solenneColors.oat,
		height: StyleSheet.hairlineWidth,
		marginHorizontal: solenneSpacing[3]
	},
	typeDot: {
		alignSelf: "center",
		borderRadius: 999,
		flexShrink: 0,
		height: 10,
		width: 10
	},
	emptyState: {
		borderColor: mixColor(solenneColors.stone, 0.5),
		borderRadius: solenneRadii.lg,
		borderStyle: "dashed",
		borderWidth: 1,
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[3]
	},
	emptyText: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	}
});

const eyebrowStyles = StyleSheet.create({
	row: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingBottom: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[1]
	},
	title: {
		flex: 1,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 12,
		letterSpacing: 1.2,
		textTransform: "uppercase"
	},
	countPill: {
		borderRadius: 999,
		paddingHorizontal: 8,
		paddingVertical: 2
	},
	countText: {
		fontFamily: fontFamilies.bodyBold,
		fontSize: 11,
		lineHeight: 14
	}
});

const forwardingStyles = StyleSheet.create({
	card: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[2]
	},
	left: {
		flex: 1,
		flexShrink: 1,
		gap: 1
	},
	eyebrow: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 10,
		letterSpacing: 0.8,
		textTransform: "uppercase"
	},
	address: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 12,
		lineHeight: 16
	},
	copyButton: {
		alignItems: "center",
		backgroundColor: mixColor(solenneColors.sage, 0.12),
		borderRadius: 999,
		flexDirection: "row",
		flexShrink: 0,
		gap: 4,
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: 6
	},
	copyText: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	}
});

const bannerStyles = StyleSheet.create({
	banner: {
		alignItems: "flex-start",
		backgroundColor: mixColor(solenneColors.sage, 0.1),
		borderColor: mixColor(solenneColors.sage, 0.22),
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		flexDirection: "row",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[3]
	},
	copy: {
		flex: 1,
		gap: 2
	},
	title: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 14,
		lineHeight: 20
	},
	body: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	}
});

const rowStyles = StyleSheet.create({
	row: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[3]
	},
	body: {
		flex: 1,
		flexShrink: 1,
		gap: 4
	},
	titleLine: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2]
	},
	title: {
		color: solenneColors.espresso,
		flexShrink: 1,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 14,
		lineHeight: 20
	},
	metaLine: {
		alignItems: "center",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: solenneSpacing[2]
	},
	metaItem: {
		alignItems: "center",
		flexDirection: "row",
		gap: 4
	},
	metaText: {
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16
	},
	trailing: {
		alignItems: "center",
		flexDirection: "row",
		flexShrink: 0,
		gap: solenneSpacing[1]
	},
	actions: {
		flexDirection: "row",
		gap: 0
	},
	actionButton: {
		alignItems: "center",
		borderRadius: 999,
		height: 32,
		justifyContent: "center",
		width: 32
	},
	assigneePill: {
		borderRadius: 999,
		paddingHorizontal: 8,
		paddingVertical: 2
	},
	assigneeMine: {
		backgroundColor: mixColor(solenneColors.sage, 0.16)
	},
	assigneeOther: {
		backgroundColor: solenneColors.oatLight
	},
	assigneeText: {
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 11,
		lineHeight: 14
	},
	assigneeMineText: {
		color: solenneColors.sageDark
	},
	assigneeOtherText: {
		color: solenneColors.espresso50
	}
});
