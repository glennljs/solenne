import { useQuery } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { mixColor, solenneColors } from "@/design/tokens";
import { typography } from "@/design/typography";
import { trackEvent } from "@/lib/analytics";
import {
	type AssigneeFilterValue,
	getAssigneeFilterAnalyticsValue,
	matchesAssigneeFilter,
	normalizeAssigneeFilter,
	readPersistedAssigneeFilter,
	writePersistedAssigneeFilter,
} from "@/lib/assigneeFilter";
import { KidTagsValueProvider, useHouseholdKidTagsValue } from "@/lib/kidTags";
import { AssigneeFilterToggle } from "@/screens/AssigneeFilterToggle";
import { KidFilterChips, type KidFilterValue } from "@/screens/KidFilterChips";
import { ContextualTip } from "@/screens/onboarding/ContextualTip";
import { useTaskNavigator } from "@/screens/useTaskNavigator";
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

const firstName = (nameOrEmail: string | undefined) =>
	nameOrEmail?.trim().split(/\s+/)[0] ?? "Member";

export const CalendarScreen = () => {
	const [view, setView] = useState<ViewMode>("month");
	const [selectedDate, setSelectedDate] = useState<Date>(() =>
		startOfDay(TODAY),
	);
	const [assigneeFilter, setAssigneeFilter] =
		useState<AssigneeFilterValue>("everyone");
	const [kidFilter, setKidFilter] = useState<KidFilterValue>("all");
	const { openCreateTask, openItemTask } = useTaskNavigator();
	const currentUser = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const kidTags = useHouseholdKidTagsValue(household?._id);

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

	useEffect(() => {
		let isMounted = true;
		void readPersistedAssigneeFilter().then((value) => {
			if (isMounted) setAssigneeFilter(value);
		});
		return () => {
			isMounted = false;
		};
	}, []);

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
	const currentUserId = currentUser?._id;
	const memberUserIds = useMemo(
		() => members?.map(({ user }) => user._id) ?? [],
		[members],
	);
	const effectiveAssigneeFilter =
		members === undefined
			? assigneeFilter
			: normalizeAssigneeFilter(assigneeFilter, memberUserIds);
	const assigneeFilteredItems = useMemo(
		() =>
			effectiveAssigneeFilter === "everyone"
				? visibleItems
				: visibleItems.filter((item) =>
						matchesAssigneeFilter(
							item.ownerUserId,
							effectiveAssigneeFilter,
							currentUserId,
						),
					),
		[effectiveAssigneeFilter, currentUserId, visibleItems],
	);
	// Kid filtering only applies while the household is multi-kid; a stale
	// selection (kid archived mid-session) falls back to showing everything.
	const kidFilterIsActive =
		kidTags.multiKid &&
		kidFilter !== "all" &&
		kidTags.kids.some((kid) => kid._id === kidFilter);
	const filteredItems = useMemo(
		() =>
			kidFilterIsActive
				? assigneeFilteredItems.filter((item) => item.kidId === kidFilter)
				: assigneeFilteredItems,
		[assigneeFilteredItems, kidFilter, kidFilterIsActive],
	);
	const itemsByDate = useMemo(
		() => groupItemsByDate(filteredItems),
		[filteredItems],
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
	const showAssigneeFilter = (members?.length ?? 0) > 1;
	const otherMembers = useMemo(
		() =>
			(members ?? [])
				.filter(({ user }) => user._id !== currentUserId)
				.map(({ user }) => ({
					userId: user._id,
					label: firstName(user.name ?? user.email),
				})),
		[members, currentUserId],
	);
	useEffect(() => {
		if (members === undefined || effectiveAssigneeFilter === assigneeFilter) {
			return;
		}
		setAssigneeFilter(effectiveAssigneeFilter);
		writePersistedAssigneeFilter(effectiveAssigneeFilter);
	}, [members, effectiveAssigneeFilter, assigneeFilter]);
	const handleAssigneeFilterChange = (value: AssigneeFilterValue) => {
		setAssigneeFilter(value);
		writePersistedAssigneeFilter(value);
		trackEvent("calendar_assignee_filter_changed", {
			value: getAssigneeFilterAnalyticsValue(value),
		});
	};
	const openCalendarCreateSheet = (date?: Date) => {
		openCreateTask({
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
		openItemTask(item._id, { source: "calendar" });
	};

	const handleViewChange = (nextView: ViewMode) => {
		if (nextView === view) return;
		trackEvent("calendar_view_changed", { view: nextView });
		setView(nextView);
	};

	const showCalendarTip =
		currentUser !== undefined &&
		currentUser !== null &&
		currentUser.mobileTipCalendarSeenAt === undefined;

	const handleKidFilterChange = (value: KidFilterValue) => {
		setKidFilter(value);
		trackEvent("calendar_kid_filter_changed", {
			value: value === "all" ? "all" : "kid",
		});
	};

	return (
		<KidTagsValueProvider value={kidTags}>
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
									style={{
										backgroundColor: mixColor(solenneColors.sage, 0.12),
									}}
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
							<NavButton
								icon="chevron-right"
								onPress={handleNext}
								label="Next"
							/>
						</View>
					</View>
				</View>

				<ContextualTip
					tip="calendar"
					icon="calendar"
					title="Same items, calendar view"
					body="Switch between month, week, and day to plan around school events."
					visible={showCalendarTip}
				/>

				<SegmentedControl value={view} onChange={handleViewChange} />

				<View className="gap-3">
					<CalendarLegend />
					<KidFilterChips
						value={kidFilterIsActive ? kidFilter : "all"}
						onChange={handleKidFilterChange}
						accessibilityLabel="Filter calendar by kid"
					/>
					{showAssigneeFilter ? (
						<View className="gap-2">
							<Text className="text-espresso-50 font-body-medium text-[12px] leading-[16px]">
								Assigned to
							</Text>
							<AssigneeFilterToggle
								value={effectiveAssigneeFilter}
								otherMembers={otherMembers}
								onChange={handleAssigneeFilterChange}
								accessibilityLabel="Filter calendar by assignee"
							/>
						</View>
					) : null}
				</View>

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
		</KidTagsValueProvider>
	);
};
