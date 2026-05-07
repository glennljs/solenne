import { Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors } from "@/design/tokens";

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
			className="self-start rounded-full border px-[10px] py-[3px]"
			style={{ backgroundColor: type.background, borderColor: type.ring }}
		>
			<Text
				className="text-[12px] leading-[16px]"
				style={{ color: type.text, fontFamily: fontFamilies.bodyBold }}
			>
				{type.label}
			</Text>
		</View>
	);
};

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
