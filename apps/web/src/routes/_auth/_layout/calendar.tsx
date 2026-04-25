import { api } from "@convex/_generated/api";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarLegend } from "@/components/routes/calendar/CalendarLegend";
import { CalendarPlanningDrawer } from "@/components/routes/calendar/CalendarPlanningDrawer";
import { CalendarToolbar } from "@/components/routes/calendar/CalendarToolbar";
import {
	getCalendarRangeLabel,
	getOffsetVisibleRange,
	getVisibleRange,
	groupCalendarItemsByDate,
} from "@/components/routes/calendar/calendarModel";
import type {
	CalendarItem,
	DrawerState,
	ViewMode,
} from "@/components/routes/calendar/calendarTypes";
import { DayCalendar } from "@/components/routes/calendar/DayCalendar";
import { MonthCalendar } from "@/components/routes/calendar/MonthCalendar";
import { WeekCalendar } from "@/components/routes/calendar/WeekCalendar";
import { trackEvent } from "@/lib/analytics";
import { convexQuery, useConvexQuery as useQuery } from "@/lib/convexQuery";
import { LoadingScreen } from "../../../components/LoadingScreen";

export const Route = createFileRoute("/_auth/_layout/calendar")({
	loader: async ({ context: { queryClient } }) => {
		try {
			const household = await queryClient.ensureQueryData(
				convexQuery(api.households.getCurrentHousehold),
			);

			if (!household) return;

			const today = new Date();
			const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
			const { rangeStart, rangeEnd } = getVisibleRange(
				"month",
				currentMonth,
				today,
				today,
			);

			await queryClient.prefetchQuery(
				convexQuery(api.items.listByHouseholdAndDateRange, {
					householdId: household._id,
					rangeStart,
					rangeEnd,
				}),
			);
		} catch {
			// Prefetching is best-effort. The calendar route will surface query errors.
		}
	},
	component: CalendarPage,
});

function CalendarPage() {
	const queryClient = useQueryClient();
	const household = useQuery(api.households.getCurrentHousehold);
	const today = useMemo(() => new Date(), []);
	const [view, setView] = useState<ViewMode>("month");
	const [currentMonth, setCurrentMonth] = useState(
		() => new Date(today.getFullYear(), today.getMonth(), 1),
	);
	const [currentWeekDate, setCurrentWeekDate] = useState(() => today);
	const [currentDayDate, setCurrentDayDate] = useState(() => today);
	const [hasNavigatedMonthRange, setHasNavigatedMonthRange] = useState(false);
	const [drawerState, setDrawerState] = useState<DrawerState>({
		type: "closed",
	});

	const { rangeStart, rangeEnd } = useMemo(
		() => getVisibleRange(view, currentMonth, currentWeekDate, currentDayDate),
		[view, currentMonth, currentWeekDate, currentDayDate],
	);
	const items = useQuery(
		api.items.listByHouseholdAndDateRange,
		household ? { householdId: household._id, rangeStart, rangeEnd } : "skip",
	);
	const rangeKey = `${rangeStart}-${rangeEnd}`;
	const itemsCacheRef = useRef(new Map<string, CalendarItem[]>());
	const hasLoadedItemsRef = useRef(false);

	useEffect(() => {
		if (items === undefined) return;
		itemsCacheRef.current.set(rangeKey, items);
		hasLoadedItemsRef.current = true;
	}, [items, rangeKey]);

	const visibleItems = items ?? itemsCacheRef.current.get(rangeKey) ?? [];
	const isInitialItemsLoading =
		household !== null && items === undefined && !hasLoadedItemsRef.current;
	const isRefreshingItems =
		household !== null && items === undefined && hasLoadedItemsRef.current;
	const itemsByDate = useMemo(
		() => groupCalendarItemsByDate(visibleItems),
		[visibleItems],
	);

	if (household === undefined || isInitialItemsLoading) {
		return <LoadingScreen />;
	}

	if (household === null) {
		return (
			<Navigate
				to="/onboarding"
				search={{
					step: undefined,
					tab: undefined,
					invite: undefined,
					inviteStatus: undefined,
				}}
				replace
			/>
		);
	}

	const label = getCalendarRangeLabel(
		view,
		currentMonth,
		currentWeekDate,
		currentDayDate,
	);
	const prefetchRange = (offset: number) => {
		if (!household) return;
		const adjacentRange = getOffsetVisibleRange(
			view,
			currentMonth,
			currentWeekDate,
			offset,
			currentDayDate,
		);
		void queryClient.prefetchQuery(
			convexQuery(api.items.listByHouseholdAndDateRange, {
				householdId: household._id,
				rangeStart: adjacentRange.rangeStart,
				rangeEnd: adjacentRange.rangeEnd,
			}),
		);
	};

	const handlePreviousRange = () => {
		trackEvent("calendar_range_navigated", {
			direction: "previous",
			view,
		});
		if (view === "month") {
			setHasNavigatedMonthRange(true);
			setCurrentMonth(
				(previous) =>
					new Date(previous.getFullYear(), previous.getMonth() - 1, 1),
			);
			return;
		}
		if (view === "day") {
			setCurrentDayDate(
				(previous) =>
					new Date(
						previous.getFullYear(),
						previous.getMonth(),
						previous.getDate() - 1,
					),
			);
			return;
		}
		setCurrentWeekDate(
			(previous) =>
				new Date(
					previous.getFullYear(),
					previous.getMonth(),
					previous.getDate() - 7,
				),
		);
	};

	const handleNextRange = () => {
		trackEvent("calendar_range_navigated", {
			direction: "next",
			view,
		});
		if (view === "month") {
			setHasNavigatedMonthRange(true);
			setCurrentMonth(
				(previous) =>
					new Date(previous.getFullYear(), previous.getMonth() + 1, 1),
			);
			return;
		}
		if (view === "day") {
			setCurrentDayDate(
				(previous) =>
					new Date(
						previous.getFullYear(),
						previous.getMonth(),
						previous.getDate() + 1,
					),
			);
			return;
		}
		setCurrentWeekDate(
			(previous) =>
				new Date(
					previous.getFullYear(),
					previous.getMonth(),
					previous.getDate() + 7,
				),
		);
	};

	const handleViewChange = (nextView: ViewMode) => {
		trackEvent("calendar_view_changed", { view: nextView });
		const shouldAnchorInitialMonthToToday =
			view === "month" &&
			!hasNavigatedMonthRange &&
			currentMonth.getFullYear() === today.getFullYear() &&
			currentMonth.getMonth() === today.getMonth();
		const anchor = shouldAnchorInitialMonthToToday
			? today
			: view === "month"
				? currentMonth
				: view === "week"
					? currentWeekDate
					: currentDayDate;
		setView(nextView);
		if (nextView === "month") {
			setCurrentMonth(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
			return;
		}
		if (nextView === "week") {
			setCurrentWeekDate(anchor);
			return;
		}
		setCurrentDayDate(anchor);
	};

	const handleZoomToDay = (date: Date) => {
		trackEvent("calendar_view_changed", { view: "day" });
		setView("day");
		setCurrentDayDate(date);
	};

	const handleCreateItem = (date: Date) => {
		trackEvent("calendar_create_started", { source: "calendar_cell" });
		setDrawerState({
			type: "create",
			initialDay: new Date(
				date.getFullYear(),
				date.getMonth(),
				date.getDate(),
			).getTime(),
		});
	};

	return (
		<div>
			<div className="mb-6">
				<CalendarToolbar
					label={label}
					view={view}
					isRefreshing={isRefreshingItems}
					onPrevious={handlePreviousRange}
					onNext={handleNextRange}
					onPrefetchPrevious={() => prefetchRange(-1)}
					onPrefetchNext={() => prefetchRange(1)}
					onViewChange={handleViewChange}
					onCreateItem={() => {
						trackEvent("calendar_create_started", { source: "toolbar" });
						setDrawerState(
							view === "day"
								? {
										type: "create",
										initialDay: new Date(
											currentDayDate.getFullYear(),
											currentDayDate.getMonth(),
											currentDayDate.getDate(),
										).getTime(),
									}
								: { type: "create" },
						);
					}}
				/>
			</div>

			<CalendarLegend />

			{view === "month" ? (
				<MonthCalendar
					currentMonth={currentMonth}
					today={today}
					itemsByDate={itemsByDate}
					onOpenItem={(itemId) => {
						trackEvent("calendar_item_opened", { view: "month" });
						trackEvent("inbox_item_opened", { source: "calendar" });
						setDrawerState({ type: "item", itemId });
					}}
					onCreateItem={handleCreateItem}
					onZoomToDay={handleZoomToDay}
				/>
			) : view === "week" ? (
				<WeekCalendar
					weekDate={currentWeekDate}
					today={today}
					itemsByDate={itemsByDate}
					onOpenItem={(itemId) => {
						trackEvent("calendar_item_opened", { view: "week" });
						trackEvent("inbox_item_opened", { source: "calendar" });
						setDrawerState({ type: "item", itemId });
					}}
					onCreateItem={handleCreateItem}
					onZoomToDay={handleZoomToDay}
				/>
			) : (
				<DayCalendar
					dayDate={currentDayDate}
					today={today}
					itemsByDate={itemsByDate}
					onOpenItem={(itemId) => {
						trackEvent("calendar_item_opened", { view: "day" });
						trackEvent("inbox_item_opened", { source: "calendar" });
						setDrawerState({ type: "item", itemId });
					}}
					onCreateItem={handleCreateItem}
				/>
			)}

			<CalendarPlanningDrawer
				drawerState={drawerState}
				householdId={household._id}
				onClose={() => setDrawerState({ type: "closed" })}
			/>
		</div>
	);
}
