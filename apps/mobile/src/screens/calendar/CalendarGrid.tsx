import { useMemo, type ReactNode } from "react";
import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

import {
	TODAY,
	WEEKDAY_LABELS,
	MAX_DOTS_PER_DAY,
	MONTH_COLUMN_COUNT,
	MONTH_ROW_HEIGHT,
	MONTH_GRID_HORIZONTAL_INSET,
	buildMonthGrid,
	isSameDay,
	isSameMonth,
	formatDateKey,
	formatLongDay,
	getTypeDotColor,
	type MobileCalendarItem,
	type MobileCalendarItemsByDate
} from "./calendarUtils";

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

const MonthSlot = ({ children }: { children: ReactNode }) => (
	<View style={monthStyles.slot}>{children}</View>
);

type MonthCellProps = {
	date: Date;
	isCurrentMonth: boolean;
	isToday: boolean;
	isSelected: boolean;
	items: MobileCalendarItem[];
	onSelect: () => void;
	onCreate: () => void;
};

const MonthCell = ({
	date,
	isCurrentMonth,
	isToday,
	isSelected,
	items,
	onSelect,
	onCreate
}: MonthCellProps) => {
	const visibleDots = items.slice(0, MAX_DOTS_PER_DAY);
	const overflowCount = items.length - visibleDots.length;

	const numberStyle = [
		monthStyles.dayNumber,
		!isCurrentMonth ? monthStyles.dayNumberMuted : null,
		isToday && !isSelected ? monthStyles.dayNumberToday : null,
		isSelected ? monthStyles.dayNumberSelected : null
	];

	const numberContainerStyle = [
		monthStyles.dayNumberContainer,
		isToday && !isSelected ? monthStyles.dayNumberContainerToday : null,
		isSelected ? monthStyles.dayNumberContainerSelected : null
	];

	return (
		<MonthSlot>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={formatLongDay(date)}
				accessibilityState={{ selected: isSelected }}
				onLongPress={onCreate}
				onPress={onSelect}
				style={({ pressed }) => [
					monthStyles.cellButton,
					pressed ? monthStyles.cellPressed : null
				]}
			>
				<View style={monthStyles.dayAnchor}>
					<View style={numberContainerStyle}>
						<Text style={numberStyle}>{date.getDate()}</Text>
					</View>
					<View style={monthStyles.dotRow}>
						{visibleDots.map((item) => (
							<View
								key={item._id}
								style={[monthStyles.dot, { backgroundColor: getTypeDotColor(item.type) }]}
							/>
						))}
						{overflowCount > 0 ? (
							<Text style={monthStyles.overflow}>+{overflowCount}</Text>
						) : null}
					</View>
					{isSelected ? (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={`Create item on ${formatLongDay(date)}`}
							hitSlop={6}
							onPress={onCreate}
							style={({ pressed }) => [
								monthStyles.createButton,
								pressed ? monthStyles.createButtonPressed : null
							]}
						>
							<Feather name="plus" size={10} color={solenneColors.surface} />
						</Pressable>
					) : null}
				</View>
			</Pressable>
		</MonthSlot>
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
	slot: {
		alignItems: "center",
		flex: 1,
		minWidth: 0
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
	},
	cellButton: {
		alignItems: "center",
		borderRadius: solenneRadii.md,
		height: "100%",
		justifyContent: "flex-start",
		paddingTop: 2,
		width: "100%"
	},
	cellPressed: {
		backgroundColor: solenneColors.surfaceHover
	},
	dayAnchor: {
		alignItems: "center",
		position: "relative",
		width: 34
	},
	createButton: {
		alignItems: "center",
		backgroundColor: solenneColors.sage,
		borderColor: solenneColors.surface,
		borderRadius: solenneRadii.full,
		borderWidth: 1,
		height: 18,
		justifyContent: "center",
		position: "absolute",
		right: -7,
		top: 20,
		width: 18
	},
	createButtonPressed: {
		backgroundColor: solenneColors.sageDark
	},
	dayNumberContainer: {
		alignItems: "center",
		borderRadius: solenneRadii.full,
		height: 34,
		justifyContent: "center",
		width: 34
	},
	dayNumberContainerToday: {
		borderColor: solenneColors.sage,
		borderWidth: 1.5
	},
	dayNumberContainerSelected: {
		backgroundColor: solenneColors.sage
	},
	dayNumber: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 16,
		lineHeight: 22
	},
	dayNumberMuted: {
		color: mixColor(solenneColors.espresso50, 0.5, solenneColors.cream)
	},
	dayNumberToday: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyBold
	},
	dayNumberSelected: {
		color: solenneColors.surface,
		fontFamily: fontFamilies.bodyBold
	},
	dotRow: {
		alignItems: "center",
		flexDirection: "row",
		gap: 4,
		minHeight: 8
	},
	dot: {
		borderRadius: solenneRadii.full,
		height: 7,
		width: 7
	},
	overflow: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 10,
		marginLeft: 2
	}
});
