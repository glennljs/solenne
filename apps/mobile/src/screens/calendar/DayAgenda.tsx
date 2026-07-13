import { Text, View } from "react-native";

import { typography } from "@/design/typography";

import { AgendaRow } from "./AgendaRow";
import { CreateDayButton } from "./CreateDayButton";
import { formatLongDay, type MobileCalendarItem } from "./calendarUtils";
import { EmptyDayState } from "./EmptyDayState";

type DayAgendaProps = {
	date: Date;
	items: MobileCalendarItem[];
	onCreate: (date: Date) => void;
	onOpenItem: (item: MobileCalendarItem) => void;
};

export const DayAgenda = ({
	date,
	items,
	onCreate,
	onOpenItem,
}: DayAgendaProps) => (
	<View className="gap-3">
		<View className="gap-[2px] px-1">
			<View className="flex-row items-center gap-2 justify-between">
				<View className="flex-1 gap-[2px]">
					<Text className="text-espresso font-body-bold text-[16px] leading-[22px]">
						{formatLongDay(date)}
					</Text>
					{items.length > 0 ? (
						<Text style={typography.meta}>
							{`${items.length} ${items.length === 1 ? "item" : "items"}`}
						</Text>
					) : null}
				</View>
				<CreateDayButton date={date} onCreate={onCreate} />
			</View>
			{items.length === 0 ? (
				<EmptyDayState date={date} onCreate={onCreate} />
			) : null}
		</View>
		{items.length > 0 ? (
			<View className="gap-2">
				{items.map((item, index) => (
					<View key={item._id}>
						<AgendaRow
							item={item}
							date={date}
							isFirst={index === 0}
							onOpenItem={onOpenItem}
						/>
					</View>
				))}
			</View>
		) : null}
	</View>
);
