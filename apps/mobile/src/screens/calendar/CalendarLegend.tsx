import { Text, View } from "react-native";

import { kidFirstName, useKidTags } from "@/lib/kidTags";

import {
	calendarLegendItemTypes,
	getTypeDotColor,
	getTypeLabel,
} from "./calendarUtils";

export const CalendarLegend = () => {
	const { kids, multiKid } = useKidTags();

	return (
		<View
			accessibilityLabel="Calendar item types"
			className="flex-row items-center flex-wrap gap-3 px-1"
		>
			{multiKid
				? kids.map((kid) => (
						<View key={kid._id} className="flex-row items-center gap-[6px]">
							<View
								className="rounded-full h-[9px] w-[9px]"
								style={{ backgroundColor: kid.colorHex }}
							/>
							<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
								{kidFirstName(kid.name)}
							</Text>
						</View>
					))
				: null}
			{calendarLegendItemTypes.map((itemType) => (
				<View key={itemType} className="flex-row items-center gap-[6px]">
					<View
						className="rounded-full h-[9px] w-[9px]"
						style={{ backgroundColor: getTypeDotColor(itemType) }}
					/>
					<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
						{getTypeLabel(itemType)}
					</Text>
				</View>
			))}
		</View>
	);
};
