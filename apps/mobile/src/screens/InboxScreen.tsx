import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import type { Id } from "@convex/_generated/dataModel";

import { api } from "@/convex/api";
import { typography } from "@/design/typography";
import { trackEvent } from "@/lib/analytics";
import { log } from "@/lib/logger";
import { useCreateTaskSheet } from "@/screens/CreateTaskSheetProvider";

import { InboxItemRow } from "./inbox/InboxItemRow";
import { RowMeta } from "./inbox/RowMeta";
import { UpcomingEventMeta } from "./inbox/UpcomingEventMeta";
import { CandidateSection } from "./inbox/CandidateSection";
import { FirstCandidateBanner } from "./inbox/FirstCandidateBanner";
import { ForwardingHint } from "./inbox/ForwardingHint";
import { InboxSection } from "./inbox/InboxSection";
import {
	formatCompletedLabel,
	formatRelativeDay,
	daysOverdue,
	groupItems,
	isTypeBadgeItemType,
	type InboxItem
} from "./inbox/inboxUtils";

type ItemRow = FunctionReturnType<typeof api.items.listByHousehold>[number];
type ItemStatusChange = "done" | "waiting" | "active";

const firstName = (nameOrEmail: string | undefined) =>
	nameOrEmail?.trim().split(/\s+/)[0] ?? "Member";

const toInboxItem = (item: ItemRow): InboxItem => ({
	...item,
	type: isTypeBadgeItemType(item.type) ? item.type : "other"
});

export const InboxScreen = () => {
	const currentUser = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip"
	);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip"
	);
	const candidates = useQuery(
		api.ingestion.listCandidatesByHousehold,
		household ? { householdId: household._id, limit: 100 } : "skip"
	);
	const items = useQuery(
		api.items.listByHousehold,
		household ? { householdId: household._id, limit: 100 } : "skip"
	);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const setItemStatus = useMutation(api.items.setStatus);
	const { openCandidateTaskSheet, openItemTaskSheet } = useCreateTaskSheet();
	const [busyCandidateId, setBusyCandidateId] =
		useState<Id<"extractionCandidates"> | null>(null);
	const [busyItemId, setBusyItemId] = useState<Id<"items"> | null>(null);
	const [candidateFilter, setCandidateFilter] = useState("all");
	const [isFirstCandidateBannerVisible, setIsFirstCandidateBannerVisible] =
		useState(false);
	const [error, setError] = useState<string | null>(null);

	const mobileItems = useMemo(() => items?.map(toInboxItem) ?? [], [items]);
	const groups = useMemo(() => groupItems(mobileItems), [mobileItems]);
	const assigneeNameByUserId = useMemo(
		() =>
			new Map(
				(members ?? []).map(({ user }) => [
					user._id,
					firstName(user.name ?? user.email)
				])
			),
		[members]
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

	useEffect(() => {
		if (shouldPresentFirstCandidateBanner) {
			setIsFirstCandidateBannerVisible(true);
		}
	}, [shouldPresentFirstCandidateBanner]);

	if (
		household === undefined ||
		forwardingInbox === undefined ||
		members === undefined ||
		candidates === undefined ||
		items === undefined
	) {
		return (
			<View className="gap-2 py-8">
				<Text style={typography.eyebrow}>Today</Text>
				<Text style={typography.title}>Inbox</Text>
				<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
					Loading inbox...
				</Text>
			</View>
		);
	}

	if (household === null) {
		return (
			<View className="gap-2 py-8">
				<Text style={typography.title}>Inbox</Text>
				<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
					Create or join a household to start using your inbox.
				</Text>
			</View>
		);
	}

	const handleCandidateApprove = async (candidateId: Id<"extractionCandidates">) => {
		if (busyCandidateId) return;
		try {
			setError(null);
			setBusyCandidateId(candidateId);
			await approveCandidate({ candidateId });
			const candidate = candidates.find((item) => item._id === candidateId);
			if (candidate) {
				trackEvent("inbox_candidate_approved", {
					itemType: candidate.itemType
				});
			}
		} catch (e) {
			log.error("Approve candidate failed", {
				candidateId,
				error: e instanceof Error ? e.message : String(e)
			});
			setError(e instanceof Error ? e.message : "Could not approve candidate.");
		} finally {
			setBusyCandidateId(null);
		}
	};

	const handleCandidateDismiss = async (candidateId: Id<"extractionCandidates">) => {
		if (busyCandidateId) return;
		try {
			setError(null);
			setBusyCandidateId(candidateId);
			await dismissCandidate({ candidateId });
			const candidate = candidates.find((item) => item._id === candidateId);
			if (candidate) {
				trackEvent("inbox_candidate_dismissed", {
					itemType: candidate.itemType
				});
			}
		} catch (e) {
			log.error("Dismiss candidate failed", {
				candidateId,
				error: e instanceof Error ? e.message : String(e)
			});
			setError(e instanceof Error ? e.message : "Could not dismiss candidate.");
		} finally {
			setBusyCandidateId(null);
		}
	};

	const handleStatusChange = async (
		itemId: Id<"items">,
		status: ItemStatusChange
	) => {
		if (busyItemId) return;
		try {
			setError(null);
			setBusyItemId(itemId);
			await setItemStatus({ itemId, status });
			trackEvent("inbox_item_status_changed", {
				source: "quick_action",
				status
			});
		} catch (e) {
			log.error("Set item status failed", {
				itemId,
				status,
				error: e instanceof Error ? e.message : String(e)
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
			}
		},
		{
			key: "waiting",
			icon: "pause-circle" as const,
			label: "Move to waiting",
			disabled: busyItemId === itemId,
			onPress: () => {
				void handleStatusChange(itemId, "waiting");
			}
		}
	];

	const buildReopenActions = (itemId: Id<"items">) => [
		{
			key: "reopen",
			icon: "rotate-ccw" as const,
			label: "Reopen",
			disabled: busyItemId === itemId,
			onPress: () => {
				void handleStatusChange(itemId, "active");
			}
		}
	];

	const getAssigneeLabel = (item: { ownerUserId?: Id<"users"> }) =>
		item.ownerUserId ? (assigneeNameByUserId.get(item.ownerUserId) ?? null) : null;
	const isMine = (item: { ownerUserId?: Id<"users"> }) =>
		currentUser?._id !== undefined && item.ownerUserId === currentUser._id;
	const hasCandidates = candidates.length > 0;
	const hasItems = mobileItems.length > 0;
	const showFirstCandidateBanner =
		hasCandidates && isFirstCandidateBannerVisible;
	const openInboxItem = (itemId: Id<"items">) => {
		trackEvent("inbox_item_opened", { source: "inbox" });
		openItemTaskSheet(itemId, { source: "inbox" });
	};

	return (
		<View className="gap-5">
			<View className="gap-1">
				<Text style={typography.eyebrow}>Today</Text>
				<Text style={typography.title}>Inbox</Text>
			</View>

			{forwardingInbox?.forwardingAddress ? (
				<ForwardingHint address={forwardingInbox.forwardingAddress} />
			) : null}

			{error ? (
				<View className="rounded-lg border border-[#d8aaa1] bg-[#fff7f4] px-3 py-2">
					<Text className="text-[#9b3d32] font-body text-[13px] leading-[18px]">
						{error}
					</Text>
				</View>
			) : null}

			{hasCandidates ? (
				<>
					{showFirstCandidateBanner ? (
						<FirstCandidateBanner
							onDismiss={() => setIsFirstCandidateBannerVisible(false)}
						/>
					) : null}
					<CandidateSection
						candidates={candidates}
						filter={candidateFilter}
						onFilterChange={setCandidateFilter}
						busyCandidateId={busyCandidateId}
						onOpen={(candidate) => {
							trackEvent("inbox_candidate_opened", {
								itemType: candidate.itemType
							});
							openCandidateTaskSheet(candidate, { source: "inbox" });
						}}
						onApprove={(candidateId) => {
							void handleCandidateApprove(candidateId);
						}}
						onDismiss={(candidateId) => {
							void handleCandidateDismiss(candidateId);
						}}
					/>
				</>
			) : null}

			{!hasCandidates && !hasItems ? (
				<View
					testID="tour-inbox-sections"
					className="rounded-lg border border-dashed border-oat px-4 py-4"
				>
					<Text className="text-espresso font-body-bold text-[15px] leading-[20px]">
						Nothing in the inbox yet
					</Text>
					<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
						Forward a school or household email to Solenne, or create an item manually.
					</Text>
				</View>
			) : null}

			<InboxSection
				title="Overdue"
				count={groups.overdue.length}
				tone="alert"
				icon="alert-triangle"
				emptyMessage="Nothing overdue."
				testID="tour-inbox-sections"
			>
				{groups.overdue.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						assigneeLabel={getAssigneeLabel(item)}
						isMine={isMine(item)}
						onOpen={openInboxItem}
						meta={
							<>
								<RowMeta
									icon="calendar"
									tone="alert"
									label={formatRelativeDay(item.dueAt!)}
								/>
								<RowMeta
									icon="alert-circle"
									tone="alert"
									label={`${daysOverdue(item.dueAt!)}d overdue`}
								/>
							</>
						}
						actions={buildOpenActions(item._id)}
					/>
				))}
			</InboxSection>

			<InboxSection
				title="Needs action"
				count={groups.needsAction.length}
				tone="neutral"
				icon="clock"
				emptyMessage="Nothing needs action."
			>
				{groups.needsAction.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						assigneeLabel={getAssigneeLabel(item)}
						isMine={isMine(item)}
						onOpen={openInboxItem}
						meta={
							<RowMeta
								icon="calendar"
								label={item.dueAt ? formatRelativeDay(item.dueAt) : "No date"}
							/>
						}
						actions={buildOpenActions(item._id)}
					/>
				))}
			</InboxSection>

			<InboxSection
				title="Upcoming events"
				count={groups.upcoming.length}
				tone="neutral"
				icon="calendar"
				emptyMessage="No events coming up."
			>
				{groups.upcoming.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						assigneeLabel={getAssigneeLabel(item)}
						isMine={isMine(item)}
						onOpen={openInboxItem}
						meta={<UpcomingEventMeta item={item} />}
					/>
				))}
			</InboxSection>

			<InboxSection
				title="Waiting on"
				count={groups.waiting.length}
				tone="muted"
				icon="pause-circle"
				emptyMessage="Nothing blocked right now."
			>
				{groups.waiting.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						hideAssignee
						onOpen={openInboxItem}
						meta={
							<RowMeta
								icon="pause-circle"
								label={
									getAssigneeLabel(item)
										? `Waiting on ${getAssigneeLabel(item)}`
										: "Blocked"
								}
							/>
						}
						actions={buildReopenActions(item._id)}
					/>
				))}
			</InboxSection>

			{groups.done.length > 0 ? (
				<InboxSection
					title="Done"
					count={groups.done.length}
					tone="muted"
					icon="check-circle"
					emptyMessage="Nothing completed recently."
				>
					{groups.done.map((item) => (
						<InboxItemRow
							key={item._id}
							item={item}
							assigneeLabel={getAssigneeLabel(item)}
							isMine={isMine(item)}
							onOpen={openInboxItem}
							meta={
								<RowMeta
									icon="check-circle"
									label={formatCompletedLabel(item.completedAt)}
								/>
							}
							actions={buildReopenActions(item._id)}
						/>
					))}
				</InboxSection>
			) : null}
		</View>
	);
};
