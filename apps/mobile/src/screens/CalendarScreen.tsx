import { Feather } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import { mixColor } from "@/design/tokens";
import { typography } from "@/design/typography";
import { demoHousehold, demoItems } from "@/demo/demoData";
import { useCreateTaskSheet } from "@/screens/CreateTaskSheetProvider";

import { MonthGrid } from "./calendar/CalendarGrid";
import { DayAgenda, WeekAgenda } from "./calendar/CalendarAgenda";
import {
	TODAY,
	startOfDay,
	addDays,
	isSameDay,
	startOfWeekMonday,
	groupItemsByDate,
	formatDateKey,
	formatMonthYear,
	formatWeekRange,
	formatLongDay,
	type ViewMode,
	type FeatherIconName
} from "./calendar/calendarUtils";

export const CalendarScreen = () => {
	const [view, setView] = useState<ViewMode>("month");
	const [selectedDate, setSelectedDate] = useState<Date>(() => startOfDay(TODAY));
	const { openCreateTaskSheet } = useCreateTaskSheet();
	const itemsByDate = useMemo(() => groupItemsByDate(demoItems), []);

	const monthAnchor = useMemo(
		() => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
		[selectedDate]
	);
	const weekStart = useMemo(() => startOfWeekMonday(selectedDate), [selectedDate]);

	const rangeLabel =
		view === "month"
			? formatMonthYear(monthAnchor)
			: view === "week"
				? formatWeekRange(weekStart)
				: formatLongDay(selectedDate);

	const handlePrevious = () => {
		if (view === "month") {
			setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1));
			return;
		}
		setSelectedDate(addDays(selectedDate, view === "week" ? -7 : -1));
	};

	const handleNext = () => {
		if (view === "month") {
			setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1));
			return;
		}
		setSelectedDate(addDays(selectedDate, view === "week" ? 7 : 1));
	};

	const isOnToday = isSameDay(selectedDate, TODAY);
	const openCalendarCreateSheet = (date?: Date) => {
		openCreateTaskSheet({
			source: "calendar",
			initialValues: date
				? { allDay: true, startAt: startOfDay(date).getTime() }
				: undefined
		});
	};

	const handleToolbarCreate = () => {
		openCalendarCreateSheet(view === "day" ? selectedDate : undefined);
	};

	return (
		<View style={styles.screen}>
			<View style={styles.header}>
				<Text style={typography.eyebrow}>{demoHousehold.timezone}</Text>
				<View style={styles.headerRow}>
					<Text style={styles.rangeTitle}>{rangeLabel}</Text>
					<View style={styles.headerActions}>
						{!isOnToday ? (
							<Pressable
								accessibilityRole="button"
								accessibilityLabel="Jump to today"
								style={styles.todayChip}
								onPress={() => setSelectedDate(startOfDay(TODAY))}
							>
								<Text style={styles.todayChipText}>Today</Text>
							</Pressable>
						) : null}
						<NavButton icon="plus" onPress={handleToolbarCreate} label="Create item" />
						<NavButton icon="chevron-left" onPress={handlePrevious} label="Previous" />
						<NavButton icon="chevron-right" onPress={handleNext} label="Next" />
					</View>
				</View>
			</View>

			<SegmentedControl value={view} onChange={setView} />

			{view === "month" ? (
				<MonthGrid
					anchor={monthAnchor}
					selectedDate={selectedDate}
					itemsByDate={itemsByDate}
					onSelect={setSelectedDate}
					onCreate={openCalendarCreateSheet}
				/>
			) : null}

			{view === "week" ? (
				<WeekAgenda
					weekStart={weekStart}
					itemsByDate={itemsByDate}
					selectedDate={selectedDate}
					onSelect={setSelectedDate}
					onCreate={openCalendarCreateSheet}
				/>
			) : (
				<DayAgenda
					date={selectedDate}
					items={itemsByDate.get(formatDateKey(selectedDate)) ?? []}
					onCreate={openCalendarCreateSheet}
				/>
			)}
		</View>
	);
};

type NavButtonProps = {
	icon: FeatherIconName;
	label: string;
	onPress: () => void;
};

const NavButton = ({ icon, label, onPress }: NavButtonProps) => (
	<Pressable
		accessibilityRole="button"
		accessibilityLabel={label}
		hitSlop={8}
		onPress={onPress}
		style={({ pressed }) => [styles.navButton, pressed ? styles.navButtonPressed : null]}
	>
		<Feather name={icon} size={18} color={solenneColors.espresso} />
	</Pressable>
);

type SegmentedControlProps = {
	value: ViewMode;
	onChange: (next: ViewMode) => void;
};

const SegmentedControl = ({ value, onChange }: SegmentedControlProps) => (
	<View style={segmentStyles.track}>
		{(["month", "week", "day"] as const).map((option) => {
			const isActive = option === value;
			return (
				<Pressable
					key={option}
					accessibilityRole="button"
					accessibilityState={{ selected: isActive }}
					onPress={() => onChange(option)}
					style={[segmentStyles.segment, isActive ? segmentStyles.segmentActive : null]}
				>
					<Text
						style={[segmentStyles.label, isActive ? segmentStyles.labelActive : null]}
					>
						{option === "month" ? "Month" : option === "week" ? "Week" : "Day"}
					</Text>
				</Pressable>
			);
		})}
	</View>
);

const styles = StyleSheet.create({
	screen: {
		gap: solenneSpacing[5],
		width: "100%"
	},
	header: {
		gap: solenneSpacing[2]
	},
	headerRow: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2],
		justifyContent: "space-between"
	},
	rangeTitle: {
		color: solenneColors.espresso,
		flexShrink: 1,
		fontFamily: fontFamilies.displayBold,
		fontSize: 26,
		letterSpacing: -0.3,
		lineHeight: 32
	},
	headerActions: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2]
	},
	todayChip: {
		backgroundColor: mixColor(solenneColors.sage, 0.12),
		borderRadius: solenneRadii.full,
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: 6
	},
	todayChipText: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	},
	navButton: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.full,
		borderWidth: 1,
		height: 36,
		justifyContent: "center",
		width: 36
	},
	navButtonPressed: {
		backgroundColor: solenneColors.surfaceHover
	}
});

const segmentStyles = StyleSheet.create({
	track: {
		backgroundColor: solenneColors.oatLight,
		borderRadius: solenneRadii.lg,
		flexDirection: "row",
		padding: 3
	},
	segment: {
		alignItems: "center",
		borderRadius: solenneRadii.md,
		flex: 1,
		justifyContent: "center",
		paddingVertical: solenneSpacing[2]
	},
	segmentActive: {
		backgroundColor: solenneColors.surface,
		shadowColor: solenneColors.espresso,
		shadowOffset: { width: 0, height: 1 },
		shadowOpacity: 0.05,
		shadowRadius: 2,
		elevation: 1
	},
	label: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 13,
		lineHeight: 18
	},
	labelActive: {
		color: solenneColors.espresso
	}
});
