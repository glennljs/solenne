import type { Id } from "@convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useMemo, useRef, useState } from "react";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import {
	type AssigneeFilterValue,
	getAssigneeFilterAnalyticsValue,
	matchesAssigneeFilter,
	normalizeAssigneeFilter,
	readPersistedAssigneeFilter,
	writePersistedAssigneeFilter,
} from "@/lib/assigneeFilter";
import { hapticSuccess, hapticWarning } from "@/lib/haptics";
import { log } from "@/lib/logger";
import { showUndoToast } from "@/lib/undoToast";
import type { AssigneeFilterMember } from "@/screens/AssigneeFilterToggle";
import { useMobileRatingPrompt } from "@/screens/useMobileRatingPrompt";
import { useTaskNavigator } from "@/screens/useTaskNavigator";

import {
	groupItems,
	hasReceivedForwardedEmail,
	type InboxItem,
	isTypeBadgeItemType,
} from "./inbox/inboxUtils";

type ItemRow = FunctionReturnType<typeof api.items.listByHousehold>[number];
type ItemStatusChange = "done" | "active";
type UseMobileInboxControllerOptions = {
	itemId?: string;
	pushEventId?: string;
};

const firstName = (nameOrEmail: string | undefined) =>
	nameOrEmail?.trim().split(/\s+/)[0] ?? "Member";

const toInboxItem = (item: ItemRow): InboxItem => ({
	...item,
	type: isTypeBadgeItemType(item.type) ? item.type : "other",
});

export const useMobileInboxController = ({
	itemId,
	pushEventId,
}: UseMobileInboxControllerOptions = {}) => {
	const currentUser = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip",
	);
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
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const restoreCandidate = useMutation(api.ingestion.restoreCandidate);
	const setItemStatus = useMutation(api.items.setStatus);
	const snoozeItem = useMutation(api.items.snooze);
	const { openCandidateTask, openItemTask } = useTaskNavigator();
	const maybeRequestReview = useMobileRatingPrompt();
	const [busyCandidateId, setBusyCandidateId] =
		useState<Id<"extractionCandidates"> | null>(null);
	const [busyItemId, setBusyItemId] = useState<Id<"items"> | null>(null);
	const [snoozeTargetItemId, setSnoozeTargetItemId] =
		useState<Id<"items"> | null>(null);
	const [candidateFilter, setCandidateFilter] = useState("all");
	const [assigneeFilter, setAssigneeFilter] =
		useState<AssigneeFilterValue>("everyone");
	const [isFirstCandidateBannerDismissed, setIsFirstCandidateBannerDismissed] =
		useState(false);
	const [error, setError] = useState<string | null>(null);
	const openedNotificationItemRef = useRef<string | null>(null);

	const mobileItems = useMemo(() => items?.map(toInboxItem) ?? [], [items]);
	const assigneeNameByUserId = useMemo(
		() =>
			new Map(
				(members ?? []).map(({ user }) => [
					user._id,
					firstName(user.name ?? user.email),
				]),
			),
		[members],
	);
	const currentUserId = currentUser?._id;
	const showAssigneeFilter = (members?.length ?? 0) > 1;
	const memberUserIds = useMemo(
		() => members?.map(({ user }) => user._id) ?? [],
		[members],
	);
	const effectiveAssigneeFilter =
		members === undefined
			? assigneeFilter
			: normalizeAssigneeFilter(assigneeFilter, memberUserIds);
	const otherMembers: AssigneeFilterMember[] = useMemo(
		() =>
			(members ?? [])
				.filter(({ user }) => user._id !== currentUserId)
				.map(({ user }) => ({
					userId: user._id,
					label: firstName(user.name ?? user.email),
				})),
		[members, currentUserId],
	);
	const filterIsActive =
		showAssigneeFilter && effectiveAssigneeFilter !== "everyone";
	const filteredItems = useMemo(
		() =>
			filterIsActive
				? mobileItems.filter((item) =>
						matchesAssigneeFilter(
							item.ownerUserId,
							effectiveAssigneeFilter,
							currentUserId,
						),
					)
				: mobileItems,
		[effectiveAssigneeFilter, currentUserId, filterIsActive, mobileItems],
	);
	const groups = useMemo(() => groupItems(filteredItems), [filteredItems]);
	const hasVisibleSectionItems =
		groups.overdue.length > 0 ||
		groups.needsAction.length > 0 ||
		groups.upcomingEvents.length > 0 ||
		groups.laterEvents.length > 0 ||
		groups.done.length > 0;
	const showFilterEmptyNotice =
		filterIsActive && mobileItems.length > 0 && !hasVisibleSectionItems;
	const filterEmptyLabel =
		effectiveAssigneeFilter === "mine"
			? "Nothing assigned to you."
			: `Nothing assigned to ${
					otherMembers.find(
						(member) => member.userId === effectiveAssigneeFilter,
					)?.label ?? "this person"
				}.`;
	const isInboxEmpty =
		candidates !== undefined &&
		items !== undefined &&
		candidates.length === 0 &&
		mobileItems.length === 0;
	const hasReceivedEmail = hasReceivedForwardedEmail(forwardingInbox);

	useEffect(() => {
		let isMounted = true;
		void readPersistedAssigneeFilter().then((value) => {
			if (isMounted) setAssigneeFilter(value);
		});
		return () => {
			isMounted = false;
		};
	}, []);

	useEffect(() => {
		if (members === undefined || effectiveAssigneeFilter === assigneeFilter) {
			return;
		}
		setAssigneeFilter(effectiveAssigneeFilter);
		writePersistedAssigneeFilter(effectiveAssigneeFilter);
	}, [members, effectiveAssigneeFilter, assigneeFilter]);

	useEffect(() => {
		if (isInboxEmpty) {
			trackEvent("inbox_empty_state_viewed", { hasReceivedEmail });
		}
	}, [isInboxEmpty, hasReceivedEmail]);

	const shouldPresentFirstCandidateBanner =
		candidates !== undefined &&
		candidates.length > 0 &&
		currentUser !== undefined &&
		currentUser !== null &&
		currentUser.firstCandidateBannerSeenAt === undefined;

	const hasApprovedItem = mobileItems.length > 0;
	const hasHouseholdPartner = (members?.length ?? 0) > 1;
	const allChecklistStepsDone =
		Boolean(forwardingInbox?.forwardingAddress) &&
		hasReceivedEmail &&
		hasApprovedItem &&
		hasHouseholdPartner;
	const showActivationChecklist =
		currentUser !== undefined &&
		currentUser !== null &&
		currentUser.activationChecklistDismissedAt === undefined &&
		!allChecklistStepsDone;
	const isLoading =
		household === undefined ||
		forwardingInbox === undefined ||
		members === undefined ||
		candidates === undefined ||
		items === undefined;
	const hasCandidates = (candidates?.length ?? 0) > 0;
	const hasItems = mobileItems.length > 0;
	const showFirstCandidateBanner =
		shouldPresentFirstCandidateBanner && !isFirstCandidateBannerDismissed;

	const handleCandidateApprove = async (
		candidateId: Id<"extractionCandidates">,
	) => {
		if (busyCandidateId || !candidates) return;
		try {
			setError(null);
			setBusyCandidateId(candidateId);
			await approveCandidate({ candidateId });
			const candidate = candidates.find((item) => item._id === candidateId);
			if (candidate) {
				trackEvent("inbox_candidate_approved", {
					itemType: candidate.itemType,
				});
			}
			hapticSuccess();
			void maybeRequestReview();
		} catch (e) {
			log.error("Approve candidate failed", {
				candidateId,
				error: e instanceof Error ? e.message : String(e),
			});
			setError(e instanceof Error ? e.message : "Could not approve candidate.");
		} finally {
			setBusyCandidateId(null);
		}
	};

	const handleCandidateDismiss = async (
		candidateId: Id<"extractionCandidates">,
	) => {
		if (busyCandidateId || !candidates) return;
		try {
			setError(null);
			setBusyCandidateId(candidateId);
			await dismissCandidate({ candidateId });
			const candidate = candidates.find((item) => item._id === candidateId);
			if (candidate) {
				trackEvent("inbox_candidate_dismissed", {
					itemType: candidate.itemType,
				});
			}
			hapticWarning();
			showUndoToast({
				message: "Candidate dismissed",
				onUndo: async () => {
					await restoreCandidate({ candidateId });
				},
			});
		} catch (e) {
			log.error("Dismiss candidate failed", {
				candidateId,
				error: e instanceof Error ? e.message : String(e),
			});
			setError(e instanceof Error ? e.message : "Could not dismiss candidate.");
		} finally {
			setBusyCandidateId(null);
		}
	};

	const handleStatusChange = async (
		itemId: Id<"items">,
		status: ItemStatusChange,
		priorStatus?: "new" | "active",
	) => {
		if (busyItemId) return;
		try {
			setError(null);
			setBusyItemId(itemId);
			await setItemStatus({ itemId, status });
			trackEvent("inbox_item_status_changed", {
				source: "quick_action",
				status,
			});
			hapticSuccess();
			if (status === "done" && priorStatus) {
				showUndoToast({
					message: "Marked done",
					onUndo: async () => {
						await setItemStatus({ itemId, status: priorStatus });
					},
				});
			}
		} catch (e) {
			log.error("Set item status failed", {
				itemId,
				status,
				error: e instanceof Error ? e.message : String(e),
			});
			setError(e instanceof Error ? e.message : "Could not update item.");
		} finally {
			setBusyItemId(null);
		}
	};

	const handleSnooze = async (
		itemId: Id<"items">,
		preset: "tomorrow" | "nextWeek",
	) => {
		if (busyItemId) return;
		try {
			setError(null);
			setBusyItemId(itemId);
			const result = await snoozeItem({ itemId, preset });
			trackEvent("inbox_item_snoozed", { preset });
			hapticSuccess();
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
		} catch (e) {
			log.error("Snooze item failed", {
				itemId,
				preset,
				error: e instanceof Error ? e.message : String(e),
			});
			setError(e instanceof Error ? e.message : "Could not snooze item.");
		} finally {
			setBusyItemId(null);
		}
	};

	const closeSnoozeSheet = () => setSnoozeTargetItemId(null);

	const buildOpenActions = (item: InboxItem) => [
		...(item.startAt === undefined
			? [
					{
						key: "snooze",
						icon: "clock" as const,
						label: "Snooze",
						disabled: busyItemId === item._id,
						onPress: () => {
							setSnoozeTargetItemId(item._id);
						},
					},
				]
			: []),
		{
			key: "done",
			icon: "check" as const,
			label: "Mark done",
			tone: "success" as const,
			disabled: busyItemId === item._id,
			onPress: () => {
				void handleStatusChange(
					item._id,
					"done",
					item.status === "active" ? "active" : "new",
				);
			},
		},
	];

	const buildReopenActions = (item: InboxItem) => [
		{
			key: "reopen",
			icon: "rotate-ccw" as const,
			label: "Reopen",
			disabled: busyItemId === item._id,
			onPress: () => {
				void handleStatusChange(item._id, "active");
			},
		},
	];

	const getAssigneeLabel = (item: { ownerUserId?: Id<"users"> }) =>
		item.ownerUserId
			? (assigneeNameByUserId.get(item.ownerUserId) ?? null)
			: null;
	const isMine = (item: { ownerUserId?: Id<"users"> }) =>
		currentUserId !== undefined && item.ownerUserId === currentUserId;
	const openInboxItem = (itemId: Id<"items">) => {
		trackEvent("inbox_item_opened", { source: "inbox" });
		openItemTask(itemId, { source: "inbox" });
	};

	useEffect(() => {
		if (!itemId || isLoading || household === null) return;
		const itemExists = mobileItems.some((item) => item._id === itemId);
		if (!itemExists) return;
		const targetKey = `${itemId}:${pushEventId ?? "route"}`;
		if (openedNotificationItemRef.current === targetKey) return;
		openedNotificationItemRef.current = targetKey;
		trackEvent("inbox_item_opened", { source: "inbox" });
		openItemTask(itemId as Id<"items">, { source: "inbox" });
	}, [household, isLoading, itemId, mobileItems, openItemTask, pushEventId]);

	const handleAssigneeFilterChange = (value: AssigneeFilterValue) => {
		setAssigneeFilter(value);
		writePersistedAssigneeFilter(value);
		trackEvent("inbox_assignee_filter_changed", {
			value: getAssigneeFilterAnalyticsValue(value),
		});
	};

	return {
		assigneeFilter: effectiveAssigneeFilter,
		buildOpenActions,
		buildReopenActions,
		busyCandidateId,
		closeSnoozeSheet,
		handleSnooze,
		snoozeTargetItemId,
		candidateFilter,
		candidates,
		error,
		forwardingInbox,
		filterEmptyLabel,
		getAssigneeLabel,
		groups,
		handleAssigneeFilterChange,
		handleCandidateApprove,
		handleCandidateDismiss,
		hasCandidates,
		hasItems,
		household,
		isLoading,
		isMine,
		openCandidateTask,
		openInboxItem,
		otherMembers,
		setCandidateFilter,
		setIsFirstCandidateBannerDismissed,
		showAssigneeFilter,
		showFilterEmptyNotice,
		showFirstCandidateBanner,
		showActivationChecklist,
		hasReceivedEmail,
		hasApprovedItem,
		hasHouseholdPartner,
	};
};
