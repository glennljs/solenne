import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import { demoUser, type DemoItem } from "@/demo/demoData";

import { FIRST_NAME_BY_USER_ID, getTypeDotColor } from "./inboxUtils";
import { QuickActionButton, type QuickAction } from "./QuickActionButton";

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
		<View style={styles.row}>
			<View style={[styles.typeDot, { backgroundColor: getTypeDotColor(item.type) }]} />
			<Pressable accessibilityRole="button" style={styles.body}>
				<Text style={styles.title} numberOfLines={1}>
					{item.title}
				</Text>
				<View style={styles.metaLine}>{meta}</View>
			</Pressable>
			<View style={styles.trailing}>
				{showAssignee ? (
					<View
						style={[
							styles.assigneePill,
							isMine ? styles.assigneeMine : styles.assigneeOther
						]}
					>
						<Text
							style={[
								styles.assigneeText,
								isMine ? styles.assigneeMineText : styles.assigneeOtherText
							]}
						>
							{isMine ? "You" : ownerLabel}
						</Text>
					</View>
				) : null}
				{actions && actions.length > 0 ? (
					<View style={styles.actions}>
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

const styles = StyleSheet.create({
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
