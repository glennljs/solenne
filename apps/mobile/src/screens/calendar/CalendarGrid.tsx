import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

import {
	buildMonthGrid,
	formatDateKey,
	isSameDay,
	isSameMonth,
	MONTH_COLUMN_COUNT,
	MONTH_GRID_HORIZONTAL_INSET,
	MONTH_ROW_HEIGHT,
	type MobileCalendarItemsByDate,
	TODAY,
	WEEKDAY_LABELS,
} from "./calendarUtils";
import { MonthCell } from "./MonthCell";
import { MonthSlot } from "./MonthSlot";

type MonthGridProps = {
	anchor: Date;
	selectedDate: Date;
	itemsByDate: MobileCalendarItemsByDate;
	onSelect: (date: Date) => void;
	onCreate: (date: Date) => void;
};

export const MonthGrid = ({
	anchor,
	selectedDate,
	itemsByDate,
	onSelect,
	onCreate,
}: MonthGridProps) => {
	const cells = useMemo(() => buildMonthGrid(anchor), [anchor]);
	const weeks = useMemo(
		() =>
			Array.from({ length: cells.length / MONTH_COLUMN_COUNT }, (_, index) =>
				cells.slice(
					index * MONTH_COLUMN_COUNT,
					index * MONTH_COLUMN_COUNT + MONTH_COLUMN_COUNT,
				),
			),
		[cells],
	);

	return (
		<View className="self-stretch w-full">
			<View
				className="overflow-hidden w-full rounded-lg"
				style={{
					borderColor: solenneColors.oat,
					borderWidth: StyleSheet.hairlineWidth,
				}}
			>
				<View
					className="gap-3 py-2"
					style={{ paddingHorizontal: MONTH_GRID_HORIZONTAL_INSET }}
				>
					<View className="flex-row w-full">
						{WEEKDAY_LABELS.map((label) => (
							<MonthSlot key={label}>
								<Text className="text-espresso-50 font-mono-medium text-[10px] tracking-[0.8px] leading-[14px] text-center uppercase">
									{label}
								</Text>
							</MonthSlot>
						))}
					</View>
					<View className="w-full">
						{weeks.map((week) => (
							<View
								key={week[0].toISOString()}
								className="flex-row items-stretch w-full"
								style={{ height: MONTH_ROW_HEIGHT }}
							>
								{week.map((date) => (
									<MonthCell
										key={date.toISOString()}
										date={date}
										isCurrentMonth={isSameMonth(date, anchor)}
										isToday={isSameDay(date, TODAY)}
										isSelected={isSameDay(date, selectedDate)}
										items={itemsByDate.get(formatDateKey(date)) ?? []}
										onSelect={() => onSelect(date)}
										onCreate={() => onCreate(date)}
									/>
								))}
							</View>
						))}
					</View>
				</View>
			</View>
		</View>
	);
};
