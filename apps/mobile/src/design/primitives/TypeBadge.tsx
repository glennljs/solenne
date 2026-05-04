import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii } from "@/design/tokens";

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
		<View
			style={[
				styles.badge,
				{ backgroundColor: type.background, borderColor: type.ring }
			]}
		>
			<Text style={[styles.text, { color: type.text }]}>{type.label}</Text>
		</View>
	);
};

const styles = StyleSheet.create({
	badge: {
		alignSelf: "flex-start",
		borderRadius: solenneRadii.full,
		borderWidth: 1,
		paddingHorizontal: 10,
		paddingVertical: 3
	},
	text: {
		fontFamily: fontFamilies.bodyBold,
		fontSize: 12,
		lineHeight: 16
	}
});

const buildTone = (color: string, label: string) => ({
	label,
	background: mixColor(color, 0.26, "#ffffff"),
	ring: mixColor(color, 0.42, "#ffffff"),
	text: mixColor(color, 0.74, "#000000")
});

const itemTypeConfig = {
	task: buildTone(solenneColors.typeTask, "Task"),
	event: buildTone(solenneColors.typeEvent, "Event"),
	deadline: buildTone(solenneColors.typeDeadline, "Deadline"),
	payment: buildTone(solenneColors.typePayment, "Payment"),
	form: buildTone(solenneColors.typeForm, "Form"),
	pickup: buildTone(solenneColors.typePickup, "Pickup"),
	bring: buildTone(solenneColors.typeBring, "Bring"),
	fyi: buildTone(solenneColors.typeFyi, "FYI"),
	other: buildTone(solenneColors.stone, "Other")
} as const;
