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
import { MonthCalendar } from "@/components/routes/calendar/MonthCalendar";
import { WeekCalendar } from "@/components/routes/calendar/WeekCalendar";
import { trackEvent } from "@/lib/analytics";
import { convexQuery, useConvexQuery as useQuery } from "@/lib/convexQuery";
import { LoadingScreen } from "../../../components/LoadingScreen";

export const Route = createFileRoute("/_auth/_layout/calendar")({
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
	const [drawerState, setDrawerState] = useState<DrawerState>({
		type: "closed",
	});

	const { rangeStart, rangeEnd } = useMemo(
		() => getVisibleRange(view, currentMonth, currentWeekDate),
		[view, currentMonth, currentWeekDate],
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

	const label = getCalendarRangeLabel(view, currentMonth, currentWeekDate);
	const prefetchRange = (offset: number) => {
		if (!household) return;
		const adjacentRange = getOffsetVisibleRange(
			view,
			currentMonth,
			currentWeekDate,
			offset,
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
			setCurrentMonth(
				(previous) =>
					new Date(previous.getFullYear(), previous.getMonth() - 1, 1),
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
			setCurrentMonth(
				(previous) =>
					new Date(previous.getFullYear(), previous.getMonth() + 1, 1),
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
		setView(nextView);
		if (nextView === "month") {
			setCurrentMonth(
				new Date(currentWeekDate.getFullYear(), currentWeekDate.getMonth(), 1),
			);
			return;
		}
		setCurrentWeekDate(currentMonth);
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
						setDrawerState({ type: "create" });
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
				/>
			) : (
				<WeekCalendar
					weekDate={currentWeekDate}
					today={today}
					itemsByDate={itemsByDate}
					onOpenItem={(itemId) => {
						trackEvent("calendar_item_opened", { view: "week" });
						trackEvent("inbox_item_opened", { source: "calendar" });
						setDrawerState({ type: "item", itemId });
					}}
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
