import type { Id } from "@convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useMemo, useRef, useState } from "react";

import { useApprovalPaywallGate } from "@/billing/useApprovalPaywallGate";
import { usePlanningWriteGate } from "@/billing/usePlanningWriteGate";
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
import { useHouseholdKidTagsValue } from "@/lib/kidTags";
import { log } from "@/lib/logger";
import { showUndoToast } from "@/lib/undoToast";
import type { AssigneeFilterMember } from "@/screens/AssigneeFilterToggle";
import type { KidFilterValue } from "@/screens/KidFilterChips";
import { useMobileRatingPrompt } from "@/screens/useMobileRatingPrompt";
import { useTaskNavigator } from "@/screens/useTaskNavigator";

import {
	getNotificationsChecklistStep,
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
	const setCandidateKid = useMutation(api.ingestion.setCandidateKid);
	const setItemStatus = useMutation(api.items.setStatus);
	const snoozeItem = useMutation(api.items.snooze);
	const { openCandidateTask, openItemTask } = useTaskNavigator();
	const { ensureCanWrite, handleWriteError } = usePlanningWriteGate();
	const { runApproval } = useApprovalPaywallGate();
	const maybeRequestReview = useMobileRatingPrompt();
	const [busyCandidateId, setBusyCandidateId] =
		useState<Id<"extractionCandidates"> | null>(null);
	const [busyItemId, setBusyItemId] = useState<Id<"items"> | null>(null);
	const [snoozeTargetItemId, setSnoozeTargetItemId] =
		useState<Id<"items"> | null>(null);
	const [candidateFilter, setCandidateFilter] = useState("all");
	const [assigneeFilter, setAssigneeFilter] =
		useState<AssigneeFilterValue>("everyone");
	const [kidFilter, setKidFilter] = useState<KidFilterValue>("all");
	const [isFirstCandidateBannerDismissed, setIsFirstCandidateBannerDismissed] =
		useState(false);
	const [error, setError] = useState<string | null>(null);
	const openedNotificationItemRef = useRef<string | null>(null);

	const mobileItems = useMemo(() => items?.map(toInboxItem) ?? [], [items]);
	const kidTags = useHouseholdKidTagsValue(household?._id);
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
	// Kid filtering only applies while the household is multi-kid; a stale
	// selection (kid archived mid-session) falls back to showing everything.
	const kidFilterIsActive =
		kidTags.multiKid &&
		kidFilter !== "all" &&
		kidTags.kids.some((kid) => kid._id === kidFilter);
	const filteredItems = useMemo(() => {
		const assigneeFiltered = filterIsActive
			? mobileItems.filter((item) =>
					matchesAssigneeFilter(
						item.ownerUserId,
						effectiveAssigneeFilter,
						currentUserId,
					),
				)
			: mobileItems;
		return kidFilterIsActive
			? assigneeFiltered.filter((item) => item.kidId === kidFilter)
			: assigneeFiltered;
	}, [
		effectiveAssigneeFilter,
		currentUserId,
		filterIsActive,
		kidFilter,
		kidFilterIsActive,
		mobileItems,
	]);
	const groups = useMemo(() => groupItems(filteredItems), [filteredItems]);
	const hasVisibleSectionItems =
		groups.overdue.length > 0 ||
		groups.needsAction.length > 0 ||
		groups.laterNeedsAction.length > 0 ||
		groups.upcomingEvents.length > 0 ||
		groups.laterEvents.length > 0 ||
		groups.done.length > 0;
	const showFilterEmptyNotice =
		(filterIsActive || kidFilterIsActive) &&
		mobileItems.length > 0 &&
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
	const filterEmptyHint =
		filterIsActive && kidFilterIsActive
			? "Clear filters to see all household items."
			: kidFilterIsActive
				? "Switch to All kids to see all household items."
				: "Switch to Everyone to see all household items.";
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
	const notificationsChecklistStep = getNotificationsChecklistStep(currentUser);
	const allChecklistStepsDone =
		Boolean(forwardingInbox?.forwardingAddress) &&
		hasReceivedEmail &&
		hasApprovedItem &&
		hasHouseholdPartner &&
		(notificationsChecklistStep === undefined ||
			notificationsChecklistStep.done);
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
			// Billing gating (blocked prompt, or the trial paywall for
			// never-trialed owners) is handled inside runApproval.
			const outcome = await runApproval(
				() => approveCandidate({ candidateId }),
				"approve_candidate",
			);
			if (outcome !== "completed") return;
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
		if (!ensureCanWrite("dismiss_candidate")) return;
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
			if (!handleWriteError(e, "dismiss_candidate")) {
				setError(
					e instanceof Error ? e.message : "Could not dismiss candidate.",
				);
			}
		} finally {
			setBusyCandidateId(null);
		}
	};

	const handleCandidateKidChange = async (
		candidateId: Id<"extractionCandidates">,
		kidId: Id<"kids"> | null,
	) => {
		if (!ensureCanWrite("change_candidate_kid")) return;
		try {
			setError(null);
			await setCandidateKid({ candidateId, kidId });
			trackEvent("candidate_kid_changed", { cleared: kidId === null });
			hapticSuccess();
		} catch (e) {
			log.error("Set candidate kid failed", {
				candidateId,
				error: e instanceof Error ? e.message : String(e),
			});
			if (!handleWriteError(e, "change_candidate_kid")) {
				setError(e instanceof Error ? e.message : "Could not update kid tag.");
			}
		}
	};

	const handleStatusChange = async (
		itemId: Id<"items">,
		status: ItemStatusChange,
		priorStatus?: "new" | "active",
	) => {
		if (busyItemId) return;
		if (!ensureCanWrite("change_item_status")) return;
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
			if (!handleWriteError(e, "change_item_status")) {
				setError(e instanceof Error ? e.message : "Could not update item.");
			}
		} finally {
			setBusyItemId(null);
		}
	};

	const handleSnooze = async (
		itemId: Id<"items">,
		preset: "tomorrow" | "nextWeek",
	) => {
		if (busyItemId) return;
		if (!ensureCanWrite("snooze_item")) return;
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
			if (!handleWriteError(e, "snooze_item")) {
				setError(e instanceof Error ? e.message : "Could not snooze item.");
			}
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

	const handleKidFilterChange = (value: KidFilterValue) => {
		setKidFilter(value);
		trackEvent("inbox_kid_filter_changed", {
			value: value === "all" ? "all" : "kid",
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
		filterEmptyHint,
		filterEmptyLabel,
		getAssigneeLabel,
		groups,
		handleAssigneeFilterChange,
		handleCandidateApprove,
		handleCandidateDismiss,
		handleCandidateKidChange,
		handleKidFilterChange,
		kidFilter: kidFilterIsActive ? kidFilter : ("all" as KidFilterValue),
		kidTags,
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
		notificationsChecklistStep,
	};
};
