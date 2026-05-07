import { Pressable, StyleSheet, Text, View } from "react-native";

import { TypeBadge } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import type { DemoCandidate } from "@/demo/demoData";

import { formatRelativeDay, getTypeDotColor, messagesById } from "./inboxUtils";
import { QuickActionButton } from "./QuickActionButton";
import { RowMeta } from "./RowMeta";

type CandidateRowProps = {
	candidate: DemoCandidate;
};

export const CandidateRow = ({ candidate }: CandidateRowProps) => {
	const message = messagesById.get(candidate.messageId);
	const sender = message?.fromName ?? message?.fromAddress ?? "Email";
	const dateLabel = candidate.dueAt ? formatRelativeDay(candidate.dueAt) : null;

	return (
		<View style={styles.row}>
			<View
				style={[styles.typeDot, { backgroundColor: getTypeDotColor(candidate.itemType) }]}
			/>
			<Pressable accessibilityRole="button" style={styles.body}>
				<View style={styles.titleLine}>
					<Text style={styles.title} numberOfLines={1}>
						{candidate.title}
					</Text>
					<TypeBadge itemType={candidate.itemType} />
				</View>
				<View style={styles.metaLine}>
					<RowMeta icon="mail" label={sender} />
					{dateLabel ? <RowMeta icon="calendar" label={dateLabel} /> : null}
				</View>
			</Pressable>
			<View style={styles.actions}>
				<QuickActionButton icon="check" label="Approve" tone="success" />
				<QuickActionButton icon="x" label="Dismiss" />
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
	actions: {
		flexDirection: "row",
		gap: 0
	}
});
