import { Feather } from "@expo/vector-icons";
import { type ComponentProps, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { TypeBadge } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import { demoUser, type DemoCandidate, type DemoItem } from "@/demo/demoData";

import {
	FIRST_NAME_BY_USER_ID,
	formatRelativeDay,
	formatTime,
	messagesById,
	getTypeDotColor
} from "./inboxUtils";

type FeatherIconName = ComponentProps<typeof Feather>["name"];

export type QuickAction = {
	key: string;
	icon: FeatherIconName;
	label: string;
	tone?: "neutral" | "success";
};

type QuickActionButtonProps = {
	icon: FeatherIconName;
	label: string;
	tone?: "neutral" | "success";
};

export const QuickActionButton = ({ icon, label, tone = "neutral" }: QuickActionButtonProps) => {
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

export const RowMeta = ({ icon, label, tone = "muted" }: RowMetaProps) => {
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

export const UpcomingEventMeta = ({ item }: { item: DemoItem }) => {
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

type InboxItemRowProps = {
	item: DemoItem;
	meta: ReactNode;
	actions?: QuickAction[];
	hideAssignee?: boolean;
};

export const InboxItemRow = ({ item, meta, actions, hideAssignee = false }: InboxItemRowProps) => {
	const isMine = item.ownerUserId === demoUser._id;
	const ownerLabel = item.ownerUserId ? FIRST_NAME_BY_USER_ID[item.ownerUserId] : undefined;
	const showAssignee = !hideAssignee && (isMine || ownerLabel !== undefined);

	return (
		<View style={rowStyles.row}>
			<View style={[rowStyles.typeDot, { backgroundColor: getTypeDotColor(item.type) }]} />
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

type CandidateRowProps = {
	candidate: DemoCandidate;
};

export const CandidateRow = ({ candidate }: CandidateRowProps) => {
	const message = messagesById.get(candidate.messageId);
	const sender = message?.fromName ?? message?.fromAddress ?? "Email";
	const dateLabel = candidate.dueAt ? formatRelativeDay(candidate.dueAt) : null;

	return (
		<View style={rowStyles.row}>
			<View
				style={[rowStyles.typeDot, { backgroundColor: getTypeDotColor(candidate.itemType) }]}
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

const rowStyles = StyleSheet.create({
	row: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[3]
	},
	typeDot: {
		alignSelf: "center",
		borderRadius: solenneRadii.full,
		flexShrink: 0,
		height: 10,
		width: 10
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
		borderRadius: solenneRadii.full,
		height: 32,
		justifyContent: "center",
		width: 32
	},
	assigneePill: {
		borderRadius: solenneRadii.full,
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
