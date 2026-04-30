import { StyleSheet, Text, View } from "react-native";

import { solenneColors, solenneFonts } from "@/design/tokens";

export type TypeBadgeItemType =
	| "task"
	| "event"
	| "deadline"
	| "payment"
	| "form"
	| "pickup"
	| "bring"
	| "fyi"
	| "other";

type TypeBadgeProps = {
	itemType: TypeBadgeItemType;
};

export const TypeBadge = ({ itemType }: TypeBadgeProps) => {
	const type = itemTypeConfig[itemType];

	return (
		<View style={[styles.badge, { backgroundColor: type.color }]}>
			<Text style={styles.text}>{type.label}</Text>
		</View>
	);
};

const styles = StyleSheet.create({
	badge: {
		alignSelf: "flex-start",
		borderRadius: 999,
		paddingHorizontal: 10,
		paddingVertical: 5
	},
	text: {
		color: solenneColors.surface,
		fontFamily: solenneFonts.body,
		fontSize: 12,
		fontWeight: "700",
		lineHeight: 16
	}
});

const itemTypeConfig = {
	task: { label: "Task", color: solenneColors.typeTask },
	event: { label: "Event", color: solenneColors.typeEvent },
	deadline: { label: "Deadline", color: solenneColors.typeDeadline },
	payment: { label: "Payment", color: solenneColors.typePayment },
	form: { label: "Form", color: solenneColors.typeForm },
	pickup: { label: "Pickup", color: solenneColors.typePickup },
	bring: { label: "Bring", color: solenneColors.typeBring },
	fyi: { label: "FYI", color: solenneColors.typeFyi },
	other: { label: "Other", color: solenneColors.espresso50 }
} as const;
