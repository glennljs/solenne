import { Feather } from "@expo/vector-icons";
import { Fragment } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

import type { MessageView } from "./data";
import { EmailCandidateRow } from "./EmailCandidateRow";

type EmailCandidatesSectionProps = {
	candidates: MessageView["candidates"];
};

export const EmailCandidatesSection = ({ candidates }: EmailCandidatesSectionProps) => {
	if (candidates.length === 0) {
		return (
			<View style={styles.emptyCandidates}>
				<Text style={styles.emptyText}>
					Solenne didn't find anything actionable in this email.
				</Text>
				<Pressable
					accessibilityRole="button"
					style={({ pressed }) => [
						styles.feedbackButton,
						pressed ? styles.feedbackPressed : null
					]}
				>
					<Feather name="flag" size={12} color={solenneColors.espresso75} />
					<Text style={styles.feedbackText}>Solenne missed something</Text>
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
			<View style={styles.sectionHeader}>
				<Text style={styles.sectionLabel}>{headerLabel}</Text>
			</View>
			<Card padding="none" style={styles.card}>
				{candidates.map((candidate, index) => (
					<Fragment key={candidate._id}>
						{index > 0 ? <View style={styles.divider} /> : null}
						<EmailCandidateRow candidate={candidate} />
					</Fragment>
				))}
			</Card>
		</View>
	);
};

const styles = StyleSheet.create({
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
	},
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
	}
});
