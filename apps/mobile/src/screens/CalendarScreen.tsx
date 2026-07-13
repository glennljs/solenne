import { useQuery } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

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
import { hapticSelection } from "@/lib/haptics";
import { KidTagsValueProvider, useHouseholdKidTagsValue } from "@/lib/kidTags";
import { AssigneeFilterToggle } from "@/screens/AssigneeFilterToggle";
import { KidFilterChips, type KidFilterValue } from "@/screens/KidFilterChips";
import { ContextualTip } from "@/screens/onboarding/ContextualTip";
import { ScreenFixedHeader } from "@/screens/ScreenScaffold";
import { useTaskNavigator } from "@/screens/useTaskNavigator";
import { MonthGrid } from "./calendar/CalendarGrid";
import { CalendarLegend } from "./calendar/CalendarLegend";
import {
	type CalendarPageOffset,
	CalendarPager,
} from "./calendar/CalendarPager";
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

// The date the calendar lands on after navigating one step in the given
// direction; must mirror the date math in navigateRange so the preloaded
// range's query args match the post-navigation query exactly.
const getAdjacentDate = (base: Date, view: ViewMode, step: number) =>
	view === "month"
		? new Date(base.getFullYear(), base.getMonth() + step, 1)
		: addDays(base, (view === "week" ? 7 : 1) * step);

const getAdjacentRange = (base: Date, view: ViewMode, step: number) => {
	const target = getAdjacentDate(base, view, step);
	const anchor = new Date(target.getFullYear(), target.getMonth(), 1);
	return getVisibleRange(view, anchor, target, target);
};

export const CalendarScreen = () => {
	const [view, setView] = useState<ViewMode>("month");
	const [selectedDate, setSelectedDate] = useState<Date>(() =>
		startOfDay(TODAY),
	);
	const [assigneeFilter, setAssigneeFilter] =
		useState<AssigneeFilterValue>("everyone");
	const [kidFilter, setKidFilter] = useState<KidFilterValue>("all");
	// Direction of a swipe that has been released but is still settling; the
	// header shows that target range while the animation plays out.
	const [pendingDirection, setPendingDirection] = useState<
		"previous" | "next" | null
	>(null);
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
	const { rangeStart, rangeEnd } = useMemo(
		() => getVisibleRange(view, monthAnchor, selectedDate, selectedDate),
		[monthAnchor, selectedDate, view],
	);
	const items = useQuery(
		api.items.listByHouseholdAndDateRange,
		household ? { householdId: household._id, rangeStart, rangeEnd } : "skip",
	);
	// The adjacent ranges feed the pager's previous/next pages, and keeping the
	// subscriptions alive means a swipe lands on data already in the Convex
	// client cache — the mobile equivalent of the web calendar's TanStack
	// prefetchQuery-on-hover.
	const previousRange = useMemo(
		() => getAdjacentRange(selectedDate, view, -1),
		[selectedDate, view],
	);
	const nextRange = useMemo(
		() => getAdjacentRange(selectedDate, view, 1),
		[selectedDate, view],
	);
	const previousItems = useQuery(
		api.items.listByHouseholdAndDateRange,
		household ? { householdId: household._id, ...previousRange } : "skip",
	);
	const nextItems = useQuery(
		api.items.listByHouseholdAndDateRange,
		household ? { householdId: household._id, ...nextRange } : "skip",
	);
	const rangeKey = `${rangeStart}-${rangeEnd}`;
	const itemsCacheRef = useRef(new Map<string, CalendarRangeCacheEntry>());
	const hasLoadedItemsRef = useRef(false);

	useEffect(() => {
		const loaded: Array<
			[
				{ rangeStart: number; rangeEnd: number },
				MobileCalendarItem[] | undefined,
			]
		> = [
			[previousRange, previousItems],
			[{ rangeStart, rangeEnd }, items],
			[nextRange, nextItems],
		];
		for (const [range, result] of loaded) {
			if (result === undefined) continue;
			itemsCacheRef.current.set(`${range.rangeStart}-${range.rangeEnd}`, {
				rangeStart: range.rangeStart,
				rangeEnd: range.rangeEnd,
				items: result,
			});
		}
		if (items !== undefined) hasLoadedItemsRef.current = true;
	}, [
		items,
		previousItems,
		nextItems,
		previousRange,
		nextRange,
		rangeStart,
		rangeEnd,
	]);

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
	// Kid filtering only applies while the household is multi-kid; a stale
	// selection (kid archived mid-session) falls back to showing everything.
	const kidFilterIsActive =
		kidTags.multiKid &&
		kidFilter !== "all" &&
		kidTags.kids.some((kid) => kid._id === kidFilter);
	// One filtered-and-grouped map per pager page. Neighbour pages fall back to
	// the range cache (or render empty) until their preload query resolves.
	const pageItemsByDate = useMemo(() => {
		const build = (
			raw: MobileCalendarItem[] | undefined,
			range: { rangeStart: number; rangeEnd: number },
		) => {
			const visible =
				raw ??
				itemsCacheRef.current.get(`${range.rangeStart}-${range.rangeEnd}`)
					?.items ??
				findCoveringRangeItems(
					itemsCacheRef.current,
					range.rangeStart,
					range.rangeEnd,
				) ??
				[];
			const assigneeFiltered =
				effectiveAssigneeFilter === "everyone"
					? visible
					: visible.filter((item) =>
							matchesAssigneeFilter(
								item.ownerUserId,
								effectiveAssigneeFilter,
								currentUserId,
							),
						);
			const filtered = kidFilterIsActive
				? assigneeFiltered.filter((item) => item.kidId === kidFilter)
				: assigneeFiltered;
			return groupItemsByDate(filtered);
		};
		return {
			previous: build(previousItems, previousRange),
			current: build(items, { rangeStart, rangeEnd }),
			next: build(nextItems, nextRange),
		};
	}, [
		items,
		previousItems,
		nextItems,
		previousRange,
		nextRange,
		rangeStart,
		rangeEnd,
		effectiveAssigneeFilter,
		currentUserId,
		kidFilter,
		kidFilterIsActive,
	]);
	// While a released swipe is settling, the header describes the range it
	// will land on (matching how the system calendars retitle at release);
	// once the navigation commits, selectedDate catches up and pending clears.
	const headerDate = pendingDirection
		? getAdjacentDate(selectedDate, view, pendingDirection === "next" ? 1 : -1)
		: selectedDate;
	const headerMonthAnchor = pendingDirection
		? new Date(headerDate.getFullYear(), headerDate.getMonth(), 1)
		: monthAnchor;
	const rangeLabel = formatRangeLabel(
		view,
		headerMonthAnchor,
		headerDate,
		headerDate,
	);

	const navigateRange = (
		direction: "previous" | "next",
		method: "buttons" | "swipe",
	) => {
		trackEvent("calendar_range_navigated", {
			direction,
			view,
			method,
		});
		const step = direction === "next" ? 1 : -1;
		if (view === "month") {
			setSelectedDate(
				new Date(selectedDate.getFullYear(), selectedDate.getMonth() + step, 1),
			);
			return;
		}
		setSelectedDate(addDays(selectedDate, (view === "week" ? 7 : 1) * step));
	};

	const handlePrevious = () => navigateRange("previous", "buttons");
	const handleNext = () => navigateRange("next", "buttons");

	const handleSwipeNavigate = (direction: "previous" | "next") => {
		setPendingDirection(null);
		navigateRange(direction, "swipe");
	};

	const handlePendingNavigate = (direction: "previous" | "next" | null) => {
		if (direction) hapticSelection();
		setPendingDirection(direction);
	};

	const isOnToday = isSameDay(headerDate, TODAY);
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

	const header = (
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
					<NavButton icon="chevron-right" onPress={handleNext} label="Next" />
				</View>
			</View>
		</View>
	);

	// One pager page: a self-contained vertical scroll of the range's grid and
	// agenda. Neighbour pages (offset ±1) render the range the calendar lands
	// on after navigating that way, with the landing date as their selection.
	const renderCalendarPage = (offset: CalendarPageOffset) => {
		const pageDate =
			offset === 0 ? selectedDate : getAdjacentDate(selectedDate, view, offset);
		const byDate =
			offset === -1
				? pageItemsByDate.previous
				: offset === 1
					? pageItemsByDate.next
					: pageItemsByDate.current;
		const pageMonthAnchor = new Date(
			pageDate.getFullYear(),
			pageDate.getMonth(),
			1,
		);
		// Month view pins the grid — no vertical scroll competes with the
		// horizontal page swipe there — and only the day agenda below scrolls.
		if (view === "month") {
			return (
				<View style={styles.monthPage}>
					<MonthGrid
						anchor={pageMonthAnchor}
						selectedDate={pageDate}
						itemsByDate={byDate}
						onSelect={setSelectedDate}
						onCreate={handleCellCreate}
					/>
					<ScrollView
						contentContainerStyle={styles.monthAgendaContent}
						contentInsetAdjustmentBehavior="automatic"
						keyboardShouldPersistTaps="handled"
						showsVerticalScrollIndicator={false}
					>
						<DayAgenda
							date={pageDate}
							items={byDate.get(formatDateKey(pageDate)) ?? []}
							onCreate={handleCellCreate}
							onOpenItem={handleOpenCalendarItem}
						/>
					</ScrollView>
				</View>
			);
		}
		return (
			<ScrollView
				contentContainerStyle={styles.pageScrollContent}
				contentInsetAdjustmentBehavior="automatic"
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
			>
				{view === "week" ? (
					<WeekAgenda
						weekStart={startOfWeekMonday(pageDate)}
						itemsByDate={byDate}
						selectedDate={pageDate}
						onSelect={setSelectedDate}
						onCreate={handleCellCreate}
						onOpenItem={handleOpenCalendarItem}
					/>
				) : null}

				{view === "day" ? (
					<DayAgenda
						date={pageDate}
						items={byDate.get(formatDateKey(pageDate)) ?? []}
						onCreate={handleCellCreate}
						onOpenItem={handleOpenCalendarItem}
					/>
				) : null}
			</ScrollView>
		);
	};

	return (
		<KidTagsValueProvider value={kidTags}>
			<View className="flex-1 bg-cream">
				<ScreenFixedHeader>{header}</ScreenFixedHeader>

				<View className="gap-5 px-4 pt-3 pb-5">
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
				</View>

				{isInitialItemsLoading ? (
					<View className="px-4">
						<LoadingCalendar />
					</View>
				) : (
					// Keyed on the visible range so a committed navigation (or view
					// change) remounts the pager recentered on the new range; the
					// recentered page shows exactly what the settled page showed.
					<CalendarPager
						key={`${view}-${rangeStart}`}
						onNavigate={handleSwipeNavigate}
						onPendingNavigate={handlePendingNavigate}
						renderPage={renderCalendarPage}
					/>
				)}
			</View>
		</KidTagsValueProvider>
	);
};

const styles = StyleSheet.create({
	monthPage: {
		flex: 1,
		gap: 20,
		paddingHorizontal: 16,
	},
	monthAgendaContent: {
		paddingBottom: 120,
	},
	pageScrollContent: {
		gap: 20,
		paddingBottom: 120,
		paddingHorizontal: 16,
	},
});
