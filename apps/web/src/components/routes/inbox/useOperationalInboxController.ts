import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useQueryClient } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import { Check, Clock, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { usePlanningWriteGate } from "@/components/billing/usePlanningWriteGate";
import type { KidFilterValue } from "@/components/kids/KidFilterChips";
import { useProductTour } from "@/components/ProductTour";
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
import { useHouseholdKidTagsValue } from "@/lib/kidTags";
import { log } from "@/lib/logger";
import { showUndoToast } from "@/lib/undoToast";
import type { InboxRowQuickAction } from "./InboxItemRow";
import type { InboxDrawerState } from "./InboxPlanningDrawerHost";
import { hasReceivedForwardedEmail } from "./inboxDisplay";
import { groupItemsIntoSections, type InboxSections } from "./inboxSections";
import type { InboxItem } from "./inboxTypes";
import {
	buildTourDemoCandidates,
	buildTourDemoItems,
	getTourPreviewRows,
} from "./tourDemoData";

type StatusChange = "done" | "active";

export const useOperationalInboxController = () => {
	const queryClient = useQueryClient();
	const setItemStatus = useMutation(api.items.setStatus);
	const snoozeItem = useMutation(api.items.snooze);
	const tour = useProductTour();
	const currentUser = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const writeGate = usePlanningWriteGate(household?._id);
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
		household
			? { householdId: household._id, limit: 100, includeOpenItems: true }
			: "skip",
	);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip",
	);
	const [drawerState, setDrawerState] = useState<InboxDrawerState>({
		type: "closed",
	});
	const [pendingStatusItemId, setPendingStatusItemId] =
		useState<Id<"items"> | null>(null);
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
	const [isFirstCandidateBannerDismissed, setIsFirstCandidateBannerDismissed] =
		useState(false);
	const [isChecklistDismissedLocally, setIsChecklistDismissedLocally] =
		useState(false);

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

	const demoOwnerUserId = members?.[0]?.user._id;
	const demoCandidates = useMemo(() => buildTourDemoCandidates(), []);
	const demoItems = useMemo(
		() => buildTourDemoItems(demoOwnerUserId),
		[demoOwnerUserId],
	);
	const isLoading =
		household === undefined ||
		(household !== null &&
			(members === undefined ||
				candidates === undefined ||
				items === undefined));

	const loadedState = useMemo(() => {
		if (!household || !members || !candidates || !items) return null;

		const assigneeNameByUserId = new Map(
			members.map(({ user }) => [
				user._id,
				user.name?.split(/\s+/)[0] ?? user.email ?? "Member",
			]),
		);
		const realSections = groupItemsIntoSections(items as InboxItem[]);
		const hasVisibleTourSectionItems =
			realSections.overdue.length > 0 ||
			realSections.needsAction.length > 0 ||
			realSections.laterNeedsAction.length > 0 ||
			realSections.upcomingEvents.length > 0;
		const { candidates: visibleCandidates, items: visibleItems } =
			getTourPreviewRows({
				isDemoPreviewActive: tour.isDemoPreviewActive,
				candidates,
				items,
				demoCandidates,
				demoItems,
				hasVisibleItems: hasVisibleTourSectionItems,
			});

		const currentUserId = currentUser?._id;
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
		const assigneeFilteredItems = filterIsActive
			? (visibleItems as InboxItem[]).filter((item) =>
					matchesAssigneeFilter(
						item.ownerUserId,
						effectiveAssigneeFilter,
						currentUserId,
					),
				)
			: (visibleItems as InboxItem[]);
		const filteredItems =
			kidFilterIsActive && !tour.isDemoPreviewActive
				? assigneeFilteredItems.filter((item) => item.kidId === kidFilter)
				: assigneeFilteredItems;
		const sections: InboxSections =
			filteredItems === items
				? realSections
				: groupItemsIntoSections(filteredItems);
		const hasAnyUnfilteredItems = (visibleItems as InboxItem[]).length > 0;
		const hasVisibleSectionItems =
			sections.overdue.length > 0 ||
			sections.needsAction.length > 0 ||
			sections.laterNeedsAction.length > 0 ||
			sections.upcomingEvents.length > 0 ||
			sections.laterEvents.length > 0 ||
			sections.done.length > 0;
		const isInboxEmpty =
			!tour.isDemoPreviewActive &&
			candidates.length === 0 &&
			!hasAnyUnfilteredItems;
		const showFilterEmptyNotice =
			(filterIsActive || kidFilterIsActive) &&
			hasAnyUnfilteredItems &&
			!hasVisibleSectionItems;
		const selectedKid = kidFilterIsActive
			? kidTags.kids.find((kid) => kid._id === kidFilter)
			: undefined;
		const filterEmptyLabel =
			filterIsActive && kidFilterIsActive
				? "No items match those filters."
				: kidFilterIsActive
					? `Nothing tagged for ${selectedKid?.name ?? "this kid"}.`
					: effectiveAssigneeFilter === "mine"
						? "Nothing assigned to you."
						: `Nothing assigned to ${
								otherMembers.find(
									(member) => member.userId === effectiveAssigneeFilter,
								)?.label ?? "this person"
							}.`;
		const filterEmptyResetTarget =
			filterIsActive && kidFilterIsActive
				? "all"
				: kidFilterIsActive
					? "kid"
					: "assignee";
		const filterEmptyActionLabel =
			filterEmptyResetTarget === "all"
				? "Clear filters"
				: filterEmptyResetTarget === "kid"
					? "Switch to All kids"
					: "Switch to Everyone";
		const shouldPresentFirstCandidateBanner =
			!tour.isDemoPreviewActive &&
			candidates.length > 0 &&
			currentUser !== undefined &&
			currentUser !== null &&
			currentUser.firstCandidateBannerSeenAt === undefined;

		const forwardingAddress =
			forwardingInbox && "forwardingAddress" in forwardingInbox
				? forwardingInbox.forwardingAddress
				: undefined;
		const hasReceivedEmail = hasReceivedForwardedEmail(forwardingInbox);
		const hasApprovedItem = items.length > 0;
		const hasHouseholdPartner = members.length > 1;
		const allChecklistStepsDone =
			Boolean(forwardingAddress) &&
			hasReceivedEmail &&
			hasApprovedItem &&
			hasHouseholdPartner;
		const shouldPresentActivationChecklist =
			!tour.isDemoPreviewActive &&
			currentUser !== undefined &&
			currentUser !== null &&
			currentUser.activationChecklistDismissedAt === undefined &&
			!allChecklistStepsDone;

		return {
			assigneeNameByUserId,
			currentUserId,
			filterEmptyActionLabel,
			filterEmptyLabel,
			filterEmptyResetTarget,
			forwardingAddress,
			hasApprovedItem,
			hasHouseholdPartner,
			hasReceivedEmail,
			isInboxEmpty,
			otherMembers,
			sections,
			showActivationChecklist:
				shouldPresentActivationChecklist && !isChecklistDismissedLocally,
			showAssigneeFilter,
			showFilterEmptyNotice,
			showFirstCandidateBanner:
				shouldPresentFirstCandidateBanner && !isFirstCandidateBannerDismissed,
			visibleCandidates,
		};
	}, [
		candidates,
		currentUser,
		demoCandidates,
		demoItems,
		effectiveAssigneeFilter,
		forwardingInbox,
		household,
		isChecklistDismissedLocally,
		isFirstCandidateBannerDismissed,
		items,
		kidFilter,
		kidFilterIsActive,
		kidTags.kids,
		members,
		tour.isDemoPreviewActive,
	]);

	const getAssigneeLabel = (item: InboxItem) =>
		loadedState && item.ownerUserId
			? (loadedState.assigneeNameByUserId.get(item.ownerUserId) ?? null)
			: null;
	const getIsMine = (item: InboxItem) =>
		loadedState?.currentUserId !== undefined &&
		item.ownerUserId === loadedState.currentUserId;

	const prefetchItem = (itemId: Id<"items">) => {
		void queryClient.prefetchQuery(convexQuery(api.items.getById, { itemId }));
	};
	const openCreateDrawer = () => {
		if (!writeGate.ensureCanWrite("manual_create")) return;
		setDrawerState({ type: "create" });
	};
	const openItem = (itemId: Id<"items">) => {
		trackEvent("inbox_item_opened", { source: "inbox" });
		setDrawerState({ type: "item", itemId });
	};
	const closeDrawer = () => setDrawerState({ type: "closed" });
	const handleAssigneeFilterChange = (value: AssigneeFilterValue) => {
		setAssigneeFilter(value);
		writePersistedAssigneeFilter(value);
		trackEvent("inbox_assignee_filter_changed", {
			value: getAssigneeFilterAnalyticsValue(value),
		});
	};
	const handleKidFilterChange = (value: KidFilterValue) => {
		setKidFilter(value);
		trackEvent("inbox_kid_filter_changed", {
			value: value === "all" ? "all" : "kid",
		});
	};

	const handleStatusChange = async (
		itemId: Id<"items">,
		status: StatusChange,
		priorStatus?: "new" | "active",
	) => {
		if (pendingStatusItemId) return;
		if (!writeGate.ensureCanWrite("change_item_status")) return;
		setPendingStatusItemId(itemId);
		try {
			await setItemStatus({ itemId, status });
			trackEvent("inbox_item_status_changed", {
				source: "quick_action",
				status,
			});
			if (status === "done" && priorStatus) {
				showUndoToast({
					message: "Marked done",
					onUndo: async () => {
						await setItemStatus({ itemId, status: priorStatus });
					},
				});
			}
		} catch (error) {
			writeGate.handleWriteError(error, "change_item_status");
			log.error("Inbox item status update failed", {
				itemId,
				status,
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setPendingStatusItemId(null);
		}
	};

	const handleSnooze = async (
		itemId: Id<"items">,
		preset: "tomorrow" | "nextWeek",
	) => {
		if (pendingStatusItemId) return;
		if (!writeGate.ensureCanWrite("snooze_item")) return;
		setPendingStatusItemId(itemId);
		try {
			const result = await snoozeItem({ itemId, preset });
			trackEvent("inbox_item_snoozed", { preset });
			showUndoToast({
				message:
					preset === "tomorrow"
						? "Snoozed to tomorrow"
						: "Snoozed to next week",
				onUndo: async () => {
					await snoozeItem({
						itemId,
						dueAt: result.previousDueAt,
						allDay: result.previousAllDay,
					});
				},
			});
		} catch (error) {
			writeGate.handleWriteError(error, "snooze_item");
			log.error("Snooze item failed", {
				itemId,
				preset,
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setPendingStatusItemId(null);
		}
	};

	const buildOpenActions = (item: InboxItem): InboxRowQuickAction[] => [
		...(item.startAt === undefined
			? ([
					{
						key: "snooze",
						label: "Snooze",
						icon: Clock,
						tone: "neutral",
						pending: pendingStatusItemId === item._id,
						menu: [
							{
								key: "tomorrow",
								label: "Tomorrow",
								onSelect: (id) => void handleSnooze(id, "tomorrow"),
							},
							{
								key: "nextWeek",
								label: "Next week",
								onSelect: (id) => void handleSnooze(id, "nextWeek"),
							},
						],
					},
				] satisfies InboxRowQuickAction[])
			: []),
		{
			key: "done",
			label: "Mark done",
			icon: Check,
			tone: "success",
			onClick: (id) =>
				void handleStatusChange(
					id,
					"done",
					item.status === "active" ? "active" : "new",
				),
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

	return {
		assigneeFilter: effectiveAssigneeFilter,
		kidFilter: kidFilterIsActive ? kidFilter : ("all" as KidFilterValue),
		kidTags,
		handleKidFilterChange,
		buildOpenActions,
		buildReopenActions,
		closeDrawer,
		drawerState,
		getAssigneeLabel,
		getIsMine,
		handleAssigneeFilterChange,
		household,
		isLoading,
		loadedState,
		openCreateDrawer,
		openItem,
		prefetchItem,
		setDrawerState,
		setIsChecklistDismissedLocally,
		setIsFirstCandidateBannerDismissed,
		writeGate,
	};
};
