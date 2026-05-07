import { useQuery } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { api } from "@/convex/api";
import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import { mixColor } from "@/design/tokens";
import { typography } from "@/design/typography";
import { useCreateTaskSheet } from "@/screens/CreateTaskSheetProvider";

import { CalendarLegend } from "./calendar/CalendarLegend";
import { MonthGrid } from "./calendar/CalendarGrid";
import { DayAgenda } from "./calendar/DayAgenda";
import { LoadingCalendar } from "./calendar/LoadingCalendar";
import { NavButton } from "./calendar/NavButton";
import { RefreshStatus } from "./calendar/RefreshStatus";
import { SegmentedControl } from "./calendar/SegmentedControl";
import { WeekAgenda } from "./calendar/WeekAgenda";
import {
	TODAY,
	startOfDay,
	addDays,
	isSameDay,
	startOfWeekMonday,
	groupItemsByDate,
	formatDateKey,
	formatRangeLabel,
	getVisibleRange,
	type MobileCalendarItem,
	type ViewMode
} from "./calendar/calendarUtils";

type CalendarRangeCacheEntry = {
	rangeStart: number;
	rangeEnd: number;
	items: MobileCalendarItem[];
};

const findCoveringRangeItems = (
	cache: Map<string, CalendarRangeCacheEntry>,
	rangeStart: number,
	rangeEnd: number
) => {
	for (const entry of cache.values()) {
		if (entry.rangeStart <= rangeStart && entry.rangeEnd >= rangeEnd) {
			return entry.items;
		}
	}
	return undefined;
};

export const CalendarScreen = () => {
	const [view, setView] = useState<ViewMode>("month");
	const [selectedDate, setSelectedDate] = useState<Date>(() => startOfDay(TODAY));
	const { openCreateTaskSheet, openItemTaskSheet } = useCreateTaskSheet();
	const household = useQuery(api.households.getCurrentHousehold);

	const monthAnchor = useMemo(
		() => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
		[selectedDate]
	);
	const weekStart = useMemo(() => startOfWeekMonday(selectedDate), [selectedDate]);
	const { rangeStart, rangeEnd } = useMemo(
		() => getVisibleRange(view, monthAnchor, selectedDate, selectedDate),
		[monthAnchor, selectedDate, view]
	);
	const items = useQuery(
		api.items.listByHouseholdAndDateRange,
		household ? { householdId: household._id, rangeStart, rangeEnd } : "skip"
	);
	const rangeKey = `${rangeStart}-${rangeEnd}`;
	const itemsCacheRef = useRef(new Map<string, CalendarRangeCacheEntry>());
	const hasLoadedItemsRef = useRef(false);

	useEffect(() => {
		if (items === undefined) return;
		itemsCacheRef.current.set(rangeKey, {
			rangeStart,
			rangeEnd,
			items
		});
		hasLoadedItemsRef.current = true;
	}, [items, rangeEnd, rangeKey, rangeStart]);

	const cachedItems =
		itemsCacheRef.current.get(rangeKey)?.items ??
		findCoveringRangeItems(itemsCacheRef.current, rangeStart, rangeEnd);
	const visibleItems =
		items ?? cachedItems ?? [];
	const hasCachedVisibleItems = cachedItems !== undefined;
	const isInitialItemsLoading =
		household !== undefined &&
		household !== null &&
		items === undefined &&
		!hasLoadedItemsRef.current;
	const isRefreshingItems =
		household !== undefined &&
		household !== null &&
		items === undefined &&
		hasLoadedItemsRef.current &&
		!hasCachedVisibleItems;
	const itemsByDate = useMemo(() => groupItemsByDate(visibleItems), [visibleItems]);
	const rangeLabel = formatRangeLabel(view, monthAnchor, selectedDate, selectedDate);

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

	const handleOpenCalendarItem = (item: MobileCalendarItem) => {
		openItemTaskSheet(item._id, { source: "calendar" });
	};

	return (
		<View style={styles.screen}>
			<View style={styles.header}>
				<Text style={typography.eyebrow}>
					{household?.timezone ?? "Calendar"}
				</Text>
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

			<CalendarLegend />

			{isRefreshingItems ? <RefreshStatus /> : null}

			{isInitialItemsLoading ? <LoadingCalendar /> : null}

			{!isInitialItemsLoading && view === "month" ? (
				<>
					<MonthGrid
						anchor={monthAnchor}
						selectedDate={selectedDate}
						itemsByDate={itemsByDate}
						onSelect={setSelectedDate}
						onCreate={openCalendarCreateSheet}
					/>
					<DayAgenda
						date={selectedDate}
						items={itemsByDate.get(formatDateKey(selectedDate)) ?? []}
						onCreate={openCalendarCreateSheet}
						onOpenItem={handleOpenCalendarItem}
					/>
				</>
			) : null}

			{!isInitialItemsLoading && view === "week" ? (
				<WeekAgenda
					weekStart={weekStart}
					itemsByDate={itemsByDate}
					selectedDate={selectedDate}
					onSelect={setSelectedDate}
					onCreate={openCalendarCreateSheet}
					onOpenItem={handleOpenCalendarItem}
				/>
			) : null}

			{!isInitialItemsLoading && view === "day" ? (
				<DayAgenda
					date={selectedDate}
					items={itemsByDate.get(formatDateKey(selectedDate)) ?? []}
					onCreate={openCalendarCreateSheet}
					onOpenItem={handleOpenCalendarItem}
				/>
			) : null}
		</View>
	);
};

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
	}
});
