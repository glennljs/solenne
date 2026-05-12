import { Text, View } from "react-native";

import {
	calendarLegendItemTypes,
	getTypeDotColor,
	getTypeLabel,
} from "./calendarUtils";

export const CalendarLegend = () => (
	<View
		accessibilityLabel="Calendar item types"
		className="flex-row items-center flex-wrap gap-3 px-1"
	>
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
