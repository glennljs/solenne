import { Feather } from "@expo/vector-icons";
import clsx from "clsx";
import { Pressable, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

import { AgendaRow } from "./AgendaRow";
import {
	addDays,
	formatDateKey,
	formatLongDay,
	formatShortWeekday,
	isSameDay,
	type MobileCalendarItem,
	type MobileCalendarItemsByDate,
	TODAY,
} from "./calendarUtils";

type WeekAgendaProps = {
	weekStart: Date;
	itemsByDate: MobileCalendarItemsByDate;
	selectedDate: Date;
	onSelect: (date: Date) => void;
	onCreate: (date: Date) => void;
	onOpenItem: (item: MobileCalendarItem) => void;
};

export const WeekAgenda = ({
	weekStart,
	itemsByDate,
	selectedDate,
	onSelect,
	onCreate,
	onOpenItem,
}: WeekAgendaProps) => {
	const days = Array.from({ length: 7 }, (_, index) =>
		addDays(weekStart, index),
	);

	return (
		<View className="gap-3">
			{days.map((date) => {
				const items = itemsByDate.get(formatDateKey(date)) ?? [];
				const isToday = isSameDay(date, TODAY);
				const isSelected = isSameDay(date, selectedDate);

				return (
					<View
						key={date.toISOString()}
						className="border-oat border rounded-lg mb-2 px-3 py-3"
						style={
							isSelected
								? {
										backgroundColor: mixColor(solenneColors.sage, 0.06),
										borderColor: mixColor(solenneColors.sage, 0.32),
									}
								: undefined
						}
					>
						<View className="flex-row gap-3">
							<Pressable
								accessibilityRole="button"
								accessibilityLabel={formatLongDay(date)}
								accessibilityState={{ selected: isSelected }}
								className={clsx(
									"items-center rounded-md gap-[2px] min-w-[44px] py-1 active:bg-surface-hover",
									isToday && "bg-sage",
								)}
								onPress={() => onSelect(date)}
							>
								<Text
									className={clsx(
										"text-espresso-50 font-mono-medium text-[10px] tracking-[0.6px] uppercase",
										isToday && "text-surface",
									)}
								>
									{formatShortWeekday(date)}
								</Text>
								<Text
									className={clsx(
										"text-espresso font-display text-[18px] leading-[22px]",
										isToday && "text-surface",
									)}
								>
									{date.getDate()}
								</Text>
							</Pressable>
							<View className="flex-1 gap-1 justify-center">
								{items.length === 0 ? (
									<Pressable
										accessibilityRole="button"
										accessibilityLabel={`Create item on ${formatLongDay(date)}`}
										onPress={() => onCreate(date)}
										className="items-center self-start rounded-full flex-row gap-1 px-2 py-[4px] active:bg-surface-hover"
									>
										<Feather
											name="plus"
											size={13}
											color={solenneColors.sageDark}
										/>
										<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
											Create item
										</Text>
									</Pressable>
								) : (
									items.map((item) => (
										<AgendaRow
											key={item._id}
											item={item}
											date={date}
											compact
											onOpenItem={onOpenItem}
										/>
									))
								)}
							</View>
						</View>
					</View>
				);
			})}
		</View>
	);
};
