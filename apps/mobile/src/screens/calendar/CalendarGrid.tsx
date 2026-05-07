import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

import {
	TODAY,
	WEEKDAY_LABELS,
	MONTH_COLUMN_COUNT,
	MONTH_ROW_HEIGHT,
	MONTH_GRID_HORIZONTAL_INSET,
	buildMonthGrid,
	isSameDay,
	isSameMonth,
	formatDateKey,
	type MobileCalendarItemsByDate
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
	onCreate
}: MonthGridProps) => {
	const cells = useMemo(() => buildMonthGrid(anchor), [anchor]);
	const weeks = useMemo(
		() =>
			Array.from({ length: cells.length / MONTH_COLUMN_COUNT }, (_, index) =>
				cells.slice(
					index * MONTH_COLUMN_COUNT,
					index * MONTH_COLUMN_COUNT + MONTH_COLUMN_COUNT
				)
			),
		[cells]
	);

	return (
		<View style={monthStyles.container}>
			<View style={monthStyles.grid}>
				<View style={monthStyles.gridInner}>
					<View style={monthStyles.weekdayRow}>
						{WEEKDAY_LABELS.map((label) => (
							<MonthSlot key={label}>
								<Text style={monthStyles.weekdayLabel}>{label}</Text>
							</MonthSlot>
						))}
					</View>
					<View style={monthStyles.weekRows}>
						{weeks.map((week) => (
							<View key={week[0].toISOString()} style={monthStyles.weekRow}>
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

const monthStyles = StyleSheet.create({
	container: {
		alignSelf: "stretch",
		width: "100%"
	},
	weekdayRow: {
		flexDirection: "row",
		width: "100%"
	},
	weekdayLabel: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 10,
		letterSpacing: 0.8,
		lineHeight: 14,
		textAlign: "center",
		textTransform: "uppercase"
	},
	grid: {
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: StyleSheet.hairlineWidth,
		overflow: "hidden",
		width: "100%"
	},
	gridInner: {
		gap: solenneSpacing[3],
		paddingHorizontal: MONTH_GRID_HORIZONTAL_INSET,
		paddingVertical: solenneSpacing[2]
	},
	weekRows: {
		width: "100%"
	},
	weekRow: {
		alignItems: "stretch",
		flexDirection: "row",
		height: MONTH_ROW_HEIGHT,
		width: "100%"
	}
});
