import type { Id } from "@convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useMemo, useState } from "react";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import { hapticSuccess, hapticWarning } from "@/lib/haptics";
import { log } from "@/lib/logger";
import { useCreateTaskSheet } from "@/screens/CreateTaskSheetProvider";

import {
	groupItems,
	type InboxItem,
	isTypeBadgeItemType,
} from "./inbox/inboxUtils";

type ItemRow = FunctionReturnType<typeof api.items.listByHousehold>[number];
type ItemStatusChange = "done" | "waiting" | "active";

const firstName = (nameOrEmail: string | undefined) =>
	nameOrEmail?.trim().split(/\s+/)[0] ?? "Member";

const toInboxItem = (item: ItemRow): InboxItem => ({
	...item,
	type: isTypeBadgeItemType(item.type) ? item.type : "other",
});

export const useMobileInboxController = () => {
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
		household ? { householdId: household._id, limit: 100 } : "skip",
	);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const setItemStatus = useMutation(api.items.setStatus);
	const { openCandidateTaskSheet, openItemTaskSheet } = useCreateTaskSheet();
	const [busyCandidateId, setBusyCandidateId] =
		useState<Id<"extractionCandidates"> | null>(null);
	const [busyItemId, setBusyItemId] = useState<Id<"items"> | null>(null);
	const [candidateFilter, setCandidateFilter] = useState("all");
	const [isFirstCandidateBannerDismissed, setIsFirstCandidateBannerDismissed] =
		useState(false);
	const [error, setError] = useState<string | null>(null);

	const mobileItems = useMemo(() => items?.map(toInboxItem) ?? [], [items]);
	const groups = useMemo(() => groupItems(mobileItems), [mobileItems]);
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
	const isInboxEmpty =
		candidates !== undefined &&
		items !== undefined &&
		candidates.length === 0 &&
		mobileItems.length === 0;

	useEffect(() => {
		if (isInboxEmpty) {
			trackEvent("inbox_empty_state_viewed");
		}
	}, [isInboxEmpty]);

	const shouldPresentFirstCandidateBanner =
		candidates !== undefined &&
		candidates.length > 0 &&
		currentUser !== undefined &&
		currentUser !== null &&
		currentUser.firstCandidateBannerSeenAt === undefined;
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

	const buildOpenActions = (itemId: Id<"items">) => [
		{
			key: "done",
			icon: "check" as const,
			label: "Mark done",
			tone: "success" as const,
			disabled: busyItemId === itemId,
			onPress: () => {
				void handleStatusChange(itemId, "done");
			},
		},
		{
			key: "waiting",
			icon: "pause-circle" as const,
			label: "Move to waiting",
			disabled: busyItemId === itemId,
			onPress: () => {
				void handleStatusChange(itemId, "waiting");
			},
		},
	];

	const buildReopenActions = (itemId: Id<"items">) => [
		{
			key: "reopen",
			icon: "rotate-ccw" as const,
			label: "Reopen",
			disabled: busyItemId === itemId,
			onPress: () => {
				void handleStatusChange(itemId, "active");
			},
		},
	];

	const getAssigneeLabel = (item: { ownerUserId?: Id<"users"> }) =>
		item.ownerUserId
			? (assigneeNameByUserId.get(item.ownerUserId) ?? null)
			: null;
	const isMine = (item: { ownerUserId?: Id<"users"> }) =>
		currentUser?._id !== undefined && item.ownerUserId === currentUser._id;
	const openInboxItem = (itemId: Id<"items">) => {
		trackEvent("inbox_item_opened", { source: "inbox" });
		openItemTaskSheet(itemId, { source: "inbox" });
	};

	return {
		buildOpenActions,
		buildReopenActions,
		busyCandidateId,
		candidateFilter,
		candidates,
		error,
		forwardingInbox,
		getAssigneeLabel,
		groups,
		handleCandidateApprove,
		handleCandidateDismiss,
		hasCandidates,
		hasItems,
		household,
		isLoading,
		isMine,
		openCandidateTaskSheet,
		openInboxItem,
		setCandidateFilter,
		setIsFirstCandidateBannerDismissed,
		showFirstCandidateBanner,
	};
};
