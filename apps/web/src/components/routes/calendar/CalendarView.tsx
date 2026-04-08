import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { PlanningItemDrawer } from "@/components/planning/PlanningItemDrawer";
import { CalendarGrid } from "./CalendarGrid";
import type { CalendarViewMode } from "./CalendarHeader";
import { CalendarHeader } from "./CalendarHeader";
import {
	formatDateKey,
	getMonthLabel,
	getMonthVisibleRange,
	getWeekLabel,
	getWeekVisibleRange,
} from "./calendarUtils";
import { DayDetail } from "./DayDetail";
import { WeekGrid } from "./WeekGrid";

export interface CalendarItem {
	_id: Id<"items">;
	actionability: "action" | "fyi";
	type: string;
	title: string;
	summary?: string;
	location?: string;
	primaryDateAt?: number;
	calendarAt: number;
	calendarTimeKind: "start" | "due";
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	status: string;
}

interface CalendarViewProps {
	householdId: Id<"households">;
}

type DrawerState =
	| { type: "closed" }
	| { type: "item"; itemId: Id<"items"> }
	| { type: "create"; initialValues: { allDay: true; startAt: number } };

export function CalendarView({ householdId }: CalendarViewProps) {
	const today = new Date();
	const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
	const [currentMonth, setCurrentMonth] = useState(
		() => new Date(today.getFullYear(), today.getMonth(), 1),
	);
	const [currentWeekDate, setCurrentWeekDate] = useState(() => today);
	const [selectedDate, setSelectedDate] = useState(() => today);
	const [drawerState, setDrawerState] = useState<DrawerState>({
		type: "closed",
	});

	const { rangeStart, rangeEnd } = useMemo(() => {
		if (viewMode === "week") {
			return getWeekVisibleRange(currentWeekDate);
		}
		return getMonthVisibleRange(
			currentMonth.getFullYear(),
			currentMonth.getMonth(),
		);
	}, [viewMode, currentMonth, currentWeekDate]);

	const items = useQuery(api.items.listByHouseholdAndDateRange, {
		householdId,
		rangeStart,
		rangeEnd,
	});

	const itemsByDate = useMemo(() => {
		const map = new Map<string, CalendarItem[]>();
		if (!items) return map;
		for (const item of items) {
			const key = formatDateKey(new Date(item.calendarAt));
			const existing = map.get(key);
			if (existing) {
				existing.push(item);
			} else {
				map.set(key, [item]);
			}
		}
		for (const dayItems of map.values()) {
			dayItems.sort(
				(a, b) =>
					a.calendarAt - b.calendarAt ||
					(a.startAt ?? a.dueAt ?? Number.POSITIVE_INFINITY) -
						(b.startAt ?? b.dueAt ?? Number.POSITIVE_INFINITY),
			);
		}
		return map;
	}, [items]);

	const selectedItems = itemsByDate.get(formatDateKey(selectedDate)) ?? [];

	const label =
		viewMode === "week"
			? getWeekLabel(currentWeekDate)
			: getMonthLabel(currentMonth);

	function handlePrev() {
		if (viewMode === "week") {
			setCurrentWeekDate(
				(prev) =>
					new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() - 7),
			);
		} else {
			setCurrentMonth(
				(prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
			);
		}
	}

	function handleNext() {
		if (viewMode === "week") {
			setCurrentWeekDate(
				(prev) =>
					new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + 7),
			);
		} else {
			setCurrentMonth(
				(prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
			);
		}
	}

	function handleToday() {
		const now = new Date();
		setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
		setCurrentWeekDate(now);
		setSelectedDate(now);
	}

	function handleViewModeChange(mode: CalendarViewMode) {
		setViewMode(mode);
		// Sync the week date to the currently selected date when switching
		if (mode === "week") {
			setCurrentWeekDate(selectedDate);
		} else {
			setCurrentMonth(
				new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
			);
		}
	}

	function handleOpenItem(itemId: Id<"items">, date: Date) {
		setSelectedDate(date);
		setDrawerState({ type: "item", itemId });
	}

	return (
		<div>
			<CalendarHeader
				label={label}
				viewMode={viewMode}
				onViewModeChange={handleViewModeChange}
				onPrev={handlePrev}
				onNext={handleNext}
				onToday={handleToday}
			/>
			{viewMode === "month" ? (
				<CalendarGrid
					currentMonth={currentMonth}
					selectedDate={selectedDate}
					onSelectDate={setSelectedDate}
					itemsByDate={itemsByDate}
				/>
			) : (
				<WeekGrid
					currentDate={currentWeekDate}
					selectedDate={selectedDate}
					onSelectDate={setSelectedDate}
					itemsByDate={itemsByDate}
				/>
			)}
			<DayDetail
				date={selectedDate}
				items={selectedItems}
				onOpenItem={(itemId) => handleOpenItem(itemId, selectedDate)}
				onCreateItem={() =>
					setDrawerState({
						type: "create",
						initialValues: {
							allDay: true,
							startAt: new Date(
								selectedDate.getFullYear(),
								selectedDate.getMonth(),
								selectedDate.getDate(),
							).getTime(),
						},
					})
				}
			/>
			{drawerState.type === "item" ? (
				<PlanningItemDrawer
					mode="item"
					itemId={drawerState.itemId}
					open
					onOpenChange={(open) => {
						if (!open) setDrawerState({ type: "closed" });
					}}
				/>
			) : drawerState.type === "create" ? (
				<PlanningItemDrawer
					mode="create"
					householdId={householdId}
					initialValues={drawerState.initialValues}
					open
					onOpenChange={(open) => {
						if (!open) setDrawerState({ type: "closed" });
					}}
				/>
			) : null}
		</div>
	);
}
