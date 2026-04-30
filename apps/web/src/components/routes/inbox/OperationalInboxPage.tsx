import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useQueryClient } from "@tanstack/react-query";
import { Navigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import {
	AlertTriangle,
	Calendar,
	CalendarClock,
	Check,
	CheckCircle2,
	PauseCircle,
	Plus,
	RotateCcw,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AssigneeFilterToggle } from "@/components/AssigneeFilterToggle";
import { useProductTour } from "@/components/ProductTour";
import { PlanningItemDrawer } from "@/components/planning/PlanningItemDrawer";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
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
import { formatItemDateLabel } from "@/lib/itemDates";
import { log } from "@/lib/logger";
import { LoadingScreen } from "../../LoadingScreen";
import { CandidateQueue } from "./CandidateQueue";
import { FirstCandidateBanner } from "./FirstCandidateBanner";
import { InboxEmptyState } from "./InboxEmptyState";
import { InboxForwardingHint } from "./InboxForwardingHint";
import { InboxItemRow, type InboxRowQuickAction } from "./InboxItemRow";
import { InboxSection } from "./InboxSection";
import {
	getCompletedRelativeLabel,
	getDaysOverdue,
	getDueSoonRelativeLabel,
	groupItemsIntoSections,
} from "./inboxSections";
import type { InboxItem } from "./inboxTypes";
import {
	buildTourDemoCandidates,
	buildTourDemoItems,
	getTourPreviewRows,
} from "./tourDemoData";
import { UpcomingEventMeta } from "./UpcomingEventMeta";

type DrawerState =
	| { type: "closed" }
	| { type: "candidate"; candidate: CandidateReviewItemData }
	| { type: "item"; itemId: Id<"items"> }
	| { type: "create" };

type StatusChange = "done" | "waiting" | "active";

export const OperationalInboxPage = () => {
	const queryClient = useQueryClient();
	const setItemStatus = useMutation(api.items.setStatus);
	const tour = useProductTour();
	const currentUser = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const candidates = useQuery(
		api.ingestion.listCandidatesByHousehold,
		household ? { householdId: household._id, limit: 100 } : "skip",
	);
	const items = useQuery(
		api.items.listByHousehold,
		household ? { householdId: household._id, limit: 100 } : "skip",
	);
	const [drawerState, setDrawerState] = useState<DrawerState>({
		type: "closed",
	});
	const [pendingStatusItemId, setPendingStatusItemId] =
		useState<Id<"items"> | null>(null);
	const [assigneeFilter, setAssigneeFilter] = useState<AssigneeFilterValue>(
		readPersistedAssigneeFilter,
	);

	const demoOwnerUserId = members?.[0]?.user._id;
	const demoCandidates = useMemo(() => buildTourDemoCandidates(), []);
	const demoItems = useMemo(
		() => buildTourDemoItems(demoOwnerUserId),
		[demoOwnerUserId],
	);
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

	if (household === undefined) {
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

	if (
		members === undefined ||
		candidates === undefined ||
		items === undefined
	) {
		return <LoadingScreen />;
	}

	const assigneeNameByUserId = new Map(
		members.map(({ user }) => [
			user._id,
			user.name?.split(/\s+/)[0] ?? user.email ?? "Member",
		]),
	);
	const realSections = groupItemsIntoSections(items as InboxItem[]);
	const hasVisibleTourSectionItems =
		realSections.overdue.length > 0 ||
		realSections.dueSoon.length > 0 ||
		realSections.upcomingEvents.length > 0 ||
		realSections.waitingOn.length > 0;
	const { candidates: visibleCandidates, items: visibleItems } =
		getTourPreviewRows({
			isDemoPreviewActive: tour.isDemoPreviewActive,
			candidates,
			items,
			demoCandidates,
			demoItems,
			hasVisibleItems: hasVisibleTourSectionItems,
		});
	const getAssigneeLabel = (item: InboxItem) =>
		item.ownerUserId
			? (assigneeNameByUserId.get(item.ownerUserId) ?? null)
			: null;
	const getWaitingOnLabel = (item: InboxItem) =>
		item.ownerUserId
			? (assigneeNameByUserId.get(item.ownerUserId) ?? null)
			: null;

	const showAssigneeFilter = members.length > 1;
	const otherMembers = members
		.filter(({ user }) => user._id !== currentUserId)
		.map(({ user }) => ({
			userId: user._id,
			label: user.name?.split(/\s+/)[0] ?? user.email ?? "Member",
		}));
	const filterIsActive =
		showAssigneeFilter &&
		effectiveAssigneeFilter !== "everyone" &&
		!tour.isDemoPreviewActive;
	const filteredItems = filterIsActive
		? (visibleItems as InboxItem[]).filter((item) =>
				matchesAssigneeFilter(
					item.ownerUserId,
					effectiveAssigneeFilter,
					currentUserId,
				),
			)
		: (visibleItems as InboxItem[]);

	const sections =
		filteredItems === items
			? realSections
			: groupItemsIntoSections(filteredItems);

	const getIsMine = (item: InboxItem) =>
		currentUserId !== undefined && item.ownerUserId === currentUserId;

	const prefetchItem = (itemId: Id<"items">) => {
		void queryClient.prefetchQuery(convexQuery(api.items.getById, { itemId }));
	};
	const openCreateDrawer = () => setDrawerState({ type: "create" });
	const openItem = (itemId: Id<"items">) => {
		trackEvent("inbox_item_opened", { source: "inbox" });
		setDrawerState({ type: "item", itemId });
	};
	const handleAssigneeFilterChange = (value: AssigneeFilterValue) => {
		setAssigneeFilter(value);
		writePersistedAssigneeFilter(value);
		trackEvent("inbox_assignee_filter_changed", {
			value: getAssigneeFilterAnalyticsValue(value),
		});
	};

	const handleStatusChange = async (
		itemId: Id<"items">,
		status: StatusChange,
	) => {
		if (pendingStatusItemId) return;
		setPendingStatusItemId(itemId);
		try {
			await setItemStatus({ itemId, status });
			trackEvent("inbox_item_status_changed", {
				source: "quick_action",
				status,
			});
		} catch (error) {
			log.error("Inbox item status update failed", {
				itemId,
				status,
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setPendingStatusItemId(null);
		}
	};

	const buildOpenActions = (item: InboxItem): InboxRowQuickAction[] => [
		{
			key: "done",
			label: "Mark done",
			icon: Check,
			tone: "success",
			onClick: (id) => void handleStatusChange(id, "done"),
			pending: pendingStatusItemId === item._id,
		},
		{
			key: "waiting",
			label: "Move to waiting",
			icon: PauseCircle,
			tone: "muted",
			onClick: (id) => void handleStatusChange(id, "waiting"),
			pending: pendingStatusItemId === item._id,
		},
	];

	const buildReopenActions = (item: InboxItem): InboxRowQuickAction[] => [
		{
			key: "reopen",
			label: "Reopen",
			icon: RotateCcw,
			tone: "neutral",
			onClick: (id) => void handleStatusChange(id, "active"),
			pending: pendingStatusItemId === item._id,
		},
	];

	const hasAnyUnfilteredItems = (visibleItems as InboxItem[]).length > 0;
	const hasVisibleSectionItems =
		sections.overdue.length > 0 ||
		sections.dueSoon.length > 0 ||
		sections.upcomingEvents.length > 0 ||
		sections.waitingOn.length > 0 ||
		sections.done.length > 0;
	const isInboxEmpty =
		!tour.isDemoPreviewActive &&
		candidates.length === 0 &&
		!hasAnyUnfilteredItems;
	const showFilterEmptyNotice =
		filterIsActive && hasAnyUnfilteredItems && !hasVisibleSectionItems;
	const filterEmptyLabel =
		effectiveAssigneeFilter === "mine"
			? "Nothing assigned to you."
			: `Nothing assigned to ${
					otherMembers.find(
						(member) => member.userId === effectiveAssigneeFilter,
					)?.label ?? "this person"
				}.`;
	const showFirstCandidateBanner =
		!tour.isDemoPreviewActive && candidates.length > 0;

	return (
		<div className="mx-auto w-full max-w-6xl space-y-6 pb-24 lg:pb-0">
			<InboxForwardingHint
				householdId={household._id}
				onCreateItem={openCreateDrawer}
			/>

			{isInboxEmpty ? null : (
				<div data-tour-id="tour-candidate-queue" className="space-y-3">
					{showFirstCandidateBanner ? (
						<FirstCandidateBanner householdId={household._id} />
					) : null}
					<CandidateQueue
						candidates={visibleCandidates}
						onOpenCandidate={(candidate) =>
							setDrawerState({ type: "candidate", candidate })
						}
					/>
				</div>
			)}

			<div data-tour-id="tour-inbox-sections" className="space-y-6">
				{isInboxEmpty ? <InboxEmptyState /> : null}
				{showAssigneeFilter && !isInboxEmpty ? (
					<div className="flex items-center justify-end px-1">
						<AssigneeFilterToggle
							value={effectiveAssigneeFilter}
							otherMembers={otherMembers}
							onChange={handleAssigneeFilterChange}
							ariaLabel="Filter inbox by assignee"
						/>
					</div>
				) : null}
				{showFilterEmptyNotice ? (
					<div className="rounded-xl border border-dashed border-stone/60 px-5 py-4 text-center">
						<p className="m-0 text-sm text-espresso-50">
							{filterEmptyLabel} Switch to{" "}
							<button
								type="button"
								onClick={() => handleAssigneeFilterChange("everyone")}
								className="cursor-pointer border-none bg-transparent p-0 text-sm font-medium text-sage-dark underline"
							>
								Everyone
							</button>{" "}
							to see all items.
						</p>
					</div>
				) : null}
				<InboxSection
					title="Overdue"
					count={sections.overdue.length}
					tone="alert"
					icon={<AlertTriangle className="h-4 w-4" />}
					emptyMessage="Nothing overdue."
				>
					{sections.overdue.map((item) => (
						<InboxItemRow
							key={item._id}
							item={item}
							assigneeLabel={getAssigneeLabel(item)}
							isMine={getIsMine(item)}
							onOpenItem={openItem}
							onPrefetchItem={prefetchItem}
							quickActions={buildOpenActions(item)}
						>
							<div className="flex items-center gap-2">
								<span className="flex items-center gap-1 text-xs text-type-deadline">
									<Calendar className="h-3 w-3" />
									{formatItemDateLabel(item) ?? "Past due"}
								</span>
								<span className="text-xs text-type-deadline/70">
									{getDaysOverdue(item)}d overdue
								</span>
							</div>
						</InboxItemRow>
					))}
				</InboxSection>

				<InboxSection
					title="Due soon"
					count={sections.dueSoon.length}
					tone="neutral"
					icon={<CalendarClock className="h-4 w-4" />}
					emptyMessage="No deadlines coming up."
				>
					{sections.dueSoon.map((item) => {
						const relative = getDueSoonRelativeLabel(item);
						return (
							<InboxItemRow
								key={item._id}
								item={item}
								assigneeLabel={getAssigneeLabel(item)}
								isMine={getIsMine(item)}
								onOpenItem={openItem}
								onPrefetchItem={prefetchItem}
								quickActions={buildOpenActions(item)}
							>
								<div className="flex items-center gap-2">
									<span
										className={`flex items-center gap-1 text-xs ${
											relative ? "text-solenne-amber" : "text-espresso-50"
										}`}
									>
										<Calendar className="h-3 w-3" />
										{relative ?? formatItemDateLabel(item) ?? "Any time"}
									</span>
								</div>
							</InboxItemRow>
						);
					})}
				</InboxSection>

				<InboxSection
					title="Upcoming events"
					count={sections.upcomingEvents.length}
					tone="neutral"
					icon={<Calendar className="h-4 w-4" />}
					emptyMessage="No events coming up."
				>
					{sections.upcomingEvents.map((item) => (
						<InboxItemRow
							key={item._id}
							item={item}
							assigneeLabel={getAssigneeLabel(item)}
							isMine={getIsMine(item)}
							onOpenItem={openItem}
							onPrefetchItem={prefetchItem}
						>
							<UpcomingEventMeta item={item} />
						</InboxItemRow>
					))}
				</InboxSection>

				<InboxSection
					title="Waiting on"
					count={sections.waitingOn.length}
					tone="muted"
					icon={<PauseCircle className="h-4 w-4" />}
					emptyMessage="Nothing blocked right now."
				>
					{sections.waitingOn.map((item) => {
						const waitingOnName = getWaitingOnLabel(item);
						const originalDate = formatItemDateLabel(item);
						return (
							<InboxItemRow
								key={item._id}
								item={item}
								assigneeLabel={null}
								onOpenItem={openItem}
								onPrefetchItem={prefetchItem}
								quickActions={buildReopenActions(item)}
							>
								<div className="flex items-center gap-2">
									<span className="flex items-center gap-1 text-xs text-espresso-50">
										<PauseCircle className="h-3 w-3" />
										{waitingOnName ? `Waiting on ${waitingOnName}` : "Blocked"}
									</span>
									{originalDate ? (
										<span className="text-xs text-espresso-50">
											· {originalDate}
										</span>
									) : null}
								</div>
							</InboxItemRow>
						);
					})}
				</InboxSection>
			</div>

			{sections.done.length > 0 ? (
				<InboxSection
					title="Done"
					count={sections.done.length}
					tone="muted"
					icon={<CheckCircle2 className="h-4 w-4" />}
					collapsible
					defaultCollapsed
				>
					{sections.done.map((item) => (
						<InboxItemRow
							key={item._id}
							item={item}
							assigneeLabel={getAssigneeLabel(item)}
							isMine={getIsMine(item)}
							onOpenItem={openItem}
							onPrefetchItem={prefetchItem}
							quickActions={buildReopenActions(item)}
						>
							<div className="flex items-center gap-2">
								<span className="flex items-center gap-1 text-xs text-espresso-50">
									<CheckCircle2 className="h-3 w-3" />
									{getCompletedRelativeLabel(item) ?? "Completed"}
								</span>
							</div>
						</InboxItemRow>
					))}
				</InboxSection>
			) : null}

			<button
				type="button"
				aria-label="Create item"
				onClick={openCreateDrawer}
				className="fixed bottom-5 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full border-none bg-sage text-surface shadow-lg transition-colors hover:bg-sage-dark lg:hidden"
			>
				<Plus className="h-6 w-6" />
			</button>

			{drawerState.type === "candidate" ? (
				<PlanningItemDrawer
					source="inbox"
					mode="candidate"
					candidate={drawerState.candidate}
					open
					onOpenChange={(open) => {
						if (!open) setDrawerState({ type: "closed" });
					}}
				/>
			) : drawerState.type === "item" ? (
				<PlanningItemDrawer
					source="inbox"
					mode="item"
					itemId={drawerState.itemId}
					open
					onOpenChange={(open) => {
						if (!open) setDrawerState({ type: "closed" });
					}}
				/>
			) : drawerState.type === "create" ? (
				<PlanningItemDrawer
					source="inbox"
					mode="create"
					householdId={household._id}
					open
					onOpenChange={(open) => {
						if (!open) setDrawerState({ type: "closed" });
					}}
				/>
			) : null}
		</div>
	);
};
