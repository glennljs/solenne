import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AssigneeFilterToggle } from "@/components/AssigneeFilterToggle";
import { BillingWritePromptDialog } from "@/components/billing/BillingWritePromptDialog";
import { usePlanningWriteGate } from "@/components/billing/usePlanningWriteGate";
import {
	KidFilterChips,
	type KidFilterValue,
} from "@/components/kids/KidFilterChips";
import { CalendarLegend } from "@/components/routes/calendar/CalendarLegend";
import { CalendarPlanningDrawer } from "@/components/routes/calendar/CalendarPlanningDrawer";
import { CalendarToolbar } from "@/components/routes/calendar/CalendarToolbar";
import { CalendarViewRenderer } from "@/components/routes/calendar/CalendarViewRenderer";
import {
	getCalendarRangeLabel,
	getCalendarShortRangeLabel,
	getOffsetVisibleRange,
	getVisibleRange,
	groupCalendarItemsByDate,
} from "@/components/routes/calendar/calendarModel";
import type {
	CalendarItem,
	DrawerState,
	ViewMode,
} from "@/components/routes/calendar/calendarTypes";
import { trackEvent } from "@/lib/analytics";
import {
	type AssigneeFilterValue,
	getAssigneeFilterAnalyticsValue,
	matchesAssigneeFilter,
	normalizeAssigneeFilter,
	readPersistedAssigneeFilter,
	writePersistedAssigneeFilter,
} from "@/lib/assigneeFilter";
import { convexQuery, useConvexQuery as useQuery } from "@/lib/convexQuery";
import { KidTagsValueProvider, useHouseholdKidTagsValue } from "@/lib/kidTags";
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
	const currentUser = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const writeGate = usePlanningWriteGate(household?._id);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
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
	const [assigneeFilter, setAssigneeFilter] = useState<AssigneeFilterValue>(
		readPersistedAssigneeFilter,
	);
	const [kidFilter, setKidFilter] = useState<KidFilterValue>("all");
	const kidTags = useHouseholdKidTagsValue(household?._id);
	// Kid filtering only applies while the household is multi-kid; a stale
	// selection (kid archived mid-session) falls back to showing everything.
	const kidFilterIsActive =
		kidTags.multiKid &&
		kidFilter !== "all" &&
		kidTags.kids.some((kid) => kid._id === kidFilter);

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
	const currentUserId = currentUser?._id;
	const memberUserIds = useMemo(
		() => members?.map(({ user }) => user._id) ?? [],
		[members],
	);
	const effectiveAssigneeFilter =
		members === undefined
			? assigneeFilter
			: normalizeAssigneeFilter(assigneeFilter, memberUserIds);
	useEffect(() => {
		if (members === undefined || effectiveAssigneeFilter === assigneeFilter) {
			return;
		}
		setAssigneeFilter(effectiveAssigneeFilter);
		writePersistedAssigneeFilter(effectiveAssigneeFilter);
	}, [members, effectiveAssigneeFilter, assigneeFilter]);
	const filteredItems = useMemo(() => {
		const assigneeFiltered =
			effectiveAssigneeFilter === "everyone"
				? visibleItems
				: visibleItems.filter((item) =>
						matchesAssigneeFilter(
							item.ownerUserId,
							effectiveAssigneeFilter,
							currentUserId,
						),
					);
		return kidFilterIsActive
			? assigneeFiltered.filter((item) => item.kidId === kidFilter)
			: assigneeFiltered;
	}, [
		visibleItems,
		effectiveAssigneeFilter,
		currentUserId,
		kidFilter,
		kidFilterIsActive,
	]);
	const itemsByDate = useMemo(
		() => groupCalendarItemsByDate(filteredItems),
		[filteredItems],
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
	const shortLabel = getCalendarShortRangeLabel(
		view,
		currentMonth,
		currentWeekDate,
		currentDayDate,
	);
	const showAssigneeFilter = (members?.length ?? 0) > 1;
	const otherMembers = (members ?? [])
		.filter(({ user }) => user._id !== currentUserId)
		.map(({ user }) => ({
			userId: user._id,
			label: user.name?.split(/\s+/)[0] ?? user.email ?? "Member",
		}));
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
		if (!writeGate.ensureCanWrite("manual_create")) return;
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

	const openCreateDrawer = (source: "toolbar" | "fab") => {
		if (!writeGate.ensureCanWrite("manual_create")) return;
		trackEvent("calendar_create_started", { source });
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
	};

	const handleOpenCalendarItem = (
		itemId: Id<"items">,
		sourceView: ViewMode,
	) => {
		trackEvent("calendar_item_opened", { view: sourceView });
		trackEvent("inbox_item_opened", { source: "calendar" });
		setDrawerState({ type: "item", itemId });
	};

	const handleAssigneeFilterChange = (value: AssigneeFilterValue) => {
		setAssigneeFilter(value);
		writePersistedAssigneeFilter(value);
		trackEvent("calendar_assignee_filter_changed", {
			value: getAssigneeFilterAnalyticsValue(value),
		});
	};

	const handleKidFilterChange = (value: KidFilterValue) => {
		setKidFilter(value);
		trackEvent("calendar_kid_filter_changed", {
			value: value === "all" ? "all" : "kid",
		});
	};

	return (
		<KidTagsValueProvider value={kidTags}>
			<div>
				<div className="mb-6">
					<CalendarToolbar
						label={label}
						shortLabel={shortLabel}
						view={view}
						isRefreshing={isRefreshingItems}
						onPrevious={handlePreviousRange}
						onNext={handleNextRange}
						onPrefetchPrevious={() => prefetchRange(-1)}
						onPrefetchNext={() => prefetchRange(1)}
						onViewChange={handleViewChange}
						onCreateItem={() => openCreateDrawer("toolbar")}
					/>
				</div>

				<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
					<CalendarLegend />
					<div className="flex flex-wrap items-center gap-3">
						<KidFilterChips
							value={kidFilterIsActive ? kidFilter : "all"}
							onChange={handleKidFilterChange}
							ariaLabel="Filter calendar by kid"
						/>
						{showAssigneeFilter ? (
							<AssigneeFilterToggle
								value={effectiveAssigneeFilter}
								otherMembers={otherMembers}
								onChange={handleAssigneeFilterChange}
								ariaLabel="Filter calendar by assignee"
							/>
						) : null}
					</div>
				</div>

				<CalendarViewRenderer
					view={view}
					currentMonth={currentMonth}
					currentWeekDate={currentWeekDate}
					currentDayDate={currentDayDate}
					today={today}
					itemsByDate={itemsByDate}
					onOpenItem={handleOpenCalendarItem}
					onCreateItem={handleCreateItem}
					onZoomToDay={handleZoomToDay}
				/>

				<button
					type="button"
					aria-label="Create item"
					onClick={() => openCreateDrawer("fab")}
					className="fixed bottom-5 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full border-none bg-sage text-surface shadow-lg transition-colors hover:bg-sage-dark sm:hidden"
				>
					<Plus className="h-6 w-6" />
				</button>

				<CalendarPlanningDrawer
					drawerState={drawerState}
					householdId={household._id}
					onClose={() => setDrawerState({ type: "closed" })}
				/>
				<BillingWritePromptDialog
					prompt={writeGate.prompt}
					onClose={writeGate.closePrompt}
					onCta={writeGate.openBilling}
				/>
			</div>
		</KidTagsValueProvider>
	);
}
