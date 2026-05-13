import { ITEM_TYPE_LABELS, type ItemType } from "@solenne/items";
import { Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors } from "@/design/tokens";

export type TypeBadgeItemType = ItemType;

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
	text: mixColor(color, 0.74, "#000000"),
});

const itemTypeConfig: Record<
	TypeBadgeItemType,
	ReturnType<typeof buildTone>
> = {
	task: buildTone(solenneColors.typeTask, ITEM_TYPE_LABELS.task),
	event: buildTone(solenneColors.typeEvent, ITEM_TYPE_LABELS.event),
	deadline: buildTone(solenneColors.typeDeadline, ITEM_TYPE_LABELS.deadline),
	payment: buildTone(solenneColors.typePayment, ITEM_TYPE_LABELS.payment),
	form: buildTone(solenneColors.typeForm, ITEM_TYPE_LABELS.form),
	pickup: buildTone(solenneColors.typePickup, ITEM_TYPE_LABELS.pickup),
	bring: buildTone(solenneColors.typeBring, ITEM_TYPE_LABELS.bring),
	fyi: buildTone(solenneColors.typeFyi, ITEM_TYPE_LABELS.fyi),
	other: buildTone(solenneColors.stone, ITEM_TYPE_LABELS.other),
};
