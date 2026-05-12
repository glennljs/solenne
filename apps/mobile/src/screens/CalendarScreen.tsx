import { useQuery } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { mixColor, solenneColors } from "@/design/tokens";
import { typography } from "@/design/typography";
import { trackEvent } from "@/lib/analytics";
import { useCreateTaskSheet } from "@/screens/CreateTaskSheetProvider";
import { MonthGrid } from "./calendar/CalendarGrid";
import { CalendarLegend } from "./calendar/CalendarLegend";
import {
	addDays,
	formatDateKey,
	formatRangeLabel,
	getVisibleRange,
	groupItemsByDate,
	isSameDay,
	type MobileCalendarItem,
	startOfDay,
	startOfWeekMonday,
	TODAY,
	type ViewMode,
} from "./calendar/calendarUtils";
import { DayAgenda } from "./calendar/DayAgenda";
import { LoadingCalendar } from "./calendar/LoadingCalendar";
import { NavButton } from "./calendar/NavButton";
import { RefreshStatus } from "./calendar/RefreshStatus";
import { SegmentedControl } from "./calendar/SegmentedControl";
import { WeekAgenda } from "./calendar/WeekAgenda";

type CalendarRangeCacheEntry = {
	rangeStart: number;
	rangeEnd: number;
	items: MobileCalendarItem[];
};

const findCoveringRangeItems = (
	cache: Map<string, CalendarRangeCacheEntry>,
	rangeStart: number,
	rangeEnd: number,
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
	const [selectedDate, setSelectedDate] = useState<Date>(() =>
		startOfDay(TODAY),
	);
	const { openCreateTaskSheet, openItemTaskSheet } = useCreateTaskSheet();
	const household = useQuery(api.households.getCurrentHousehold);

	const monthAnchor = useMemo(
		() => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
		[selectedDate],
	);
	const weekStart = useMemo(
		() => startOfWeekMonday(selectedDate),
		[selectedDate],
	);
	const { rangeStart, rangeEnd } = useMemo(
		() => getVisibleRange(view, monthAnchor, selectedDate, selectedDate),
		[monthAnchor, selectedDate, view],
	);
	const items = useQuery(
		api.items.listByHouseholdAndDateRange,
		household ? { householdId: household._id, rangeStart, rangeEnd } : "skip",
	);
	const rangeKey = `${rangeStart}-${rangeEnd}`;
	const itemsCacheRef = useRef(new Map<string, CalendarRangeCacheEntry>());
	const hasLoadedItemsRef = useRef(false);

	useEffect(() => {
		if (items === undefined) return;
		itemsCacheRef.current.set(rangeKey, {
			rangeStart,
			rangeEnd,
			items,
		});
		hasLoadedItemsRef.current = true;
	}, [items, rangeEnd, rangeKey, rangeStart]);

	const cachedItems =
		itemsCacheRef.current.get(rangeKey)?.items ??
		findCoveringRangeItems(itemsCacheRef.current, rangeStart, rangeEnd);
	const visibleItems = items ?? cachedItems ?? [];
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
	const itemsByDate = useMemo(
		() => groupItemsByDate(visibleItems),
		[visibleItems],
	);
	const rangeLabel = formatRangeLabel(
		view,
		monthAnchor,
		selectedDate,
		selectedDate,
	);

	const handlePrevious = () => {
		trackEvent("calendar_range_navigated", {
			direction: "previous",
			view,
		});
		if (view === "month") {
			setSelectedDate(
				new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1),
			);
			return;
		}
		setSelectedDate(addDays(selectedDate, view === "week" ? -7 : -1));
	};

	const handleNext = () => {
		trackEvent("calendar_range_navigated", {
			direction: "next",
			view,
		});
		if (view === "month") {
			setSelectedDate(
				new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1),
			);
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
				: undefined,
		});
	};

	const handleToolbarCreate = () => {
		trackEvent("calendar_create_started", { source: "toolbar" });
		openCalendarCreateSheet(view === "day" ? selectedDate : undefined);
	};

	const handleCellCreate = (date: Date) => {
		trackEvent("calendar_create_started", { source: "calendar_cell" });
		openCalendarCreateSheet(date);
	};

	const handleOpenCalendarItem = (item: MobileCalendarItem) => {
		trackEvent("calendar_item_opened", { view });
		trackEvent("inbox_item_opened", { source: "calendar" });
		openItemTaskSheet(item._id, { source: "calendar" });
	};

	const handleViewChange = (nextView: ViewMode) => {
		if (nextView === view) return;
		trackEvent("calendar_view_changed", { view: nextView });
		setView(nextView);
	};

	return (
		<View className="gap-5 w-full">
			<View className="gap-2">
				<Text style={typography.eyebrow}>
					{household?.timezone ?? "Calendar"}
				</Text>
				<View className="items-center flex-row gap-2 justify-between">
					<Text className="text-espresso shrink font-display text-[26px] tracking-[-0.3px] leading-[32px]">
						{rangeLabel}
					</Text>
					<View className="items-center flex-row gap-2">
						{!isOnToday ? (
							<Pressable
								accessibilityRole="button"
								accessibilityLabel="Jump to today"
								style={{ backgroundColor: mixColor(solenneColors.sage, 0.12) }}
								className="rounded-full px-3 py-[6px]"
								onPress={() => setSelectedDate(startOfDay(TODAY))}
							>
								<Text className="text-sage-dark font-body-medium text-[12px] leading-[16px]">
									Today
								</Text>
							</Pressable>
						) : null}
						<NavButton
							icon="plus"
							onPress={handleToolbarCreate}
							label="Create item"
						/>
						<NavButton
							icon="chevron-left"
							onPress={handlePrevious}
							label="Previous"
						/>
						<NavButton icon="chevron-right" onPress={handleNext} label="Next" />
					</View>
				</View>
			</View>

			<SegmentedControl value={view} onChange={handleViewChange} />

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
						onCreate={handleCellCreate}
					/>
					<DayAgenda
						date={selectedDate}
						items={itemsByDate.get(formatDateKey(selectedDate)) ?? []}
						onCreate={handleCellCreate}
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
					onCreate={handleCellCreate}
					onOpenItem={handleOpenCalendarItem}
				/>
			) : null}

			{!isInitialItemsLoading && view === "day" ? (
				<DayAgenda
					date={selectedDate}
					items={itemsByDate.get(formatDateKey(selectedDate)) ?? []}
					onCreate={handleCellCreate}
					onOpenItem={handleOpenCalendarItem}
				/>
			) : null}
		</View>
	);
};
