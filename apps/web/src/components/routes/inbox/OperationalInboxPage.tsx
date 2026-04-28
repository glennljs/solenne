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
	Clock,
	PauseCircle,
	Plus,
	RotateCcw,
} from "lucide-react";
import { useState } from "react";
import { PlanningItemDrawer } from "@/components/planning/PlanningItemDrawer";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { useProductTour } from "@/components/ProductTour";
import { trackEvent } from "@/lib/analytics";
import { convexQuery, useConvexQuery as useQuery } from "@/lib/convexQuery";
import { formatItemDateLabel } from "@/lib/itemDates";
import { log } from "@/lib/logger";
import { LoadingScreen } from "../../LoadingScreen";
import { CandidateQueue } from "./CandidateQueue";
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

type DrawerState =
	| { type: "closed" }
	| { type: "candidate"; candidate: CandidateReviewItemData }
	| { type: "item"; itemId: Id<"items"> }
	| { type: "create" };

type StatusChange = "done" | "waiting" | "active";

export const OperationalInboxPage = () => {
	const queryClient = useQueryClient();
	const setItemStatus = useMutation(api.items.setStatus);
	const resetTour = useMutation(api.users.resetProductTour);
	const tour = useProductTour();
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
	const getAssigneeLabel = (item: InboxItem) =>
		item.ownerUserId
			? (assigneeNameByUserId.get(item.ownerUserId) ?? null)
			: null;
	const getWaitingOnLabel = (item: InboxItem) =>
		item.ownerUserId
			? (assigneeNameByUserId.get(item.ownerUserId) ?? null)
			: null;

	const sections = groupItemsIntoSections(items as InboxItem[]);

	const prefetchItem = (itemId: Id<"items">) => {
		void queryClient.prefetchQuery(convexQuery(api.items.getById, { itemId }));
	};
	const openCreateDrawer = () => setDrawerState({ type: "create" });
	const openItem = (itemId: Id<"items">) => {
		trackEvent("inbox_item_opened", { source: "inbox" });
		setDrawerState({ type: "item", itemId });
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

	return (
		<div className="mx-auto w-full max-w-6xl space-y-6 pb-24 lg:pb-0">
			<div className="flex justify-end">
				<button
					type="button"
					onClick={() => {
						void resetTour({}).then(() => tour.start());
					}}
					className="rounded-md border border-dashed border-oat px-2 py-1 text-xs text-espresso-50 hover:bg-oat-light"
				>
					Reset tour (dev)
				</button>
			</div>

			<InboxForwardingHint
				householdId={household._id}
				onCreateItem={openCreateDrawer}
			/>

			{candidates.length > 0 ? (
				<div data-tour-id="tour-candidate-queue">
					<CandidateQueue
						candidates={candidates}
						onOpenCandidate={(candidate) =>
							setDrawerState({ type: "candidate", candidate })
						}
					/>
				</div>
			) : (
				<div
					data-tour-id="tour-candidate-queue"
					aria-hidden="true"
					className="h-px"
				/>
			)}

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

			<div data-tour-id="tour-inbox-sections">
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
			</div>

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
						onOpenItem={openItem}
						onPrefetchItem={prefetchItem}
					>
						<div className="flex items-center gap-2">
							<span className="flex items-center gap-1 text-xs text-espresso-50">
								<Calendar className="h-3 w-3" />
								{formatItemDateLabel(item) ?? "Any time"}
							</span>
							{item.startAt && !item.allDay ? (
								<span className="flex items-center gap-1 text-xs text-espresso-50">
									<Clock className="h-3 w-3" />
									{new Date(item.startAt).toLocaleTimeString("en-US", {
										hour: "numeric",
										minute: "2-digit",
									})}
								</span>
							) : null}
						</div>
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
