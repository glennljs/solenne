import { Feather } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { IconButton, TypeBadge } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";

import type { CandidateView } from "./data";
import { EmailStatusChip } from "./EmailStatusChip";

type EmailCandidateRowProps = {
	candidate: CandidateView;
};

export const EmailCandidateRow = ({ candidate }: EmailCandidateRowProps) => {
	const isPending = candidate.status === "pendingReview";
	const statusMeta =
		candidate.status === "promoted"
			? { label: "Added", tone: "added" as const }
			: candidate.status === "dismissed"
				? { label: "Dismissed", tone: "dismissed" as const }
				: null;

	return (
		<View style={styles.row}>
			<View style={styles.rowMain}>
				<View style={styles.metaRow}>
					<TypeBadge itemType={candidate.itemType} />
					{statusMeta ? (
						<EmailStatusChip tone={statusMeta.tone} label={statusMeta.label} />
					) : null}
				</View>
				<Text style={styles.title}>{candidate.title}</Text>
				{candidate.summary ? (
					<Text style={styles.summary}>{candidate.summary}</Text>
				) : null}
			</View>
			{isPending ? (
				<View style={styles.actions}>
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
