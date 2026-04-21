import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@solenne/ui";
import { useQueryClient } from "@tanstack/react-query";
import { Navigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { PlanningItemDrawer } from "@/components/planning/PlanningItemDrawer";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { HeaderActions } from "@/components/shell/HeaderActions";
import { convexQuery, useConvexQuery as useQuery } from "@/lib/convexQuery";
import { compareByPrimaryDate } from "@/lib/itemDates";
import { LoadingScreen } from "../../LoadingScreen";
import { CandidateQueue } from "./CandidateQueue";
import { getUpcomingItemsRange, isPast, isUpcoming } from "./inboxDates";
import type { InboxItem } from "./inboxTypes";
import { OverdueItems } from "./OverdueItems";
import { UpcomingItems } from "./UpcomingItems";

type DrawerState =
	| { type: "closed" }
	| { type: "candidate"; candidate: CandidateReviewItemData }
	| { type: "item"; itemId: Id<"items"> }
	| { type: "create" };

export const OperationalInboxPage = () => {
	const queryClient = useQueryClient();
	const household = useQuery(api.households.getCurrentHousehold);
	const [upcomingItemsRange] = useState(() => getUpcomingItemsRange());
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
	const upcomingRangeItems = useQuery(
		api.items.listByHouseholdAndDateRange,
		household
			? {
					householdId: household._id,
					rangeStart: upcomingItemsRange.rangeStart,
					rangeEnd: upcomingItemsRange.rangeEnd,
				}
			: "skip",
	);
	const [drawerState, setDrawerState] = useState<DrawerState>({
		type: "closed",
	});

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
		items === undefined ||
		upcomingRangeItems === undefined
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
	const visibleItems = [...items].sort(compareByPrimaryDate);
	const overdueItems = visibleItems
		.filter((item) => item.actionability !== "fyi" && isPast(item))
		.slice(0, 5);
	const upcomingItems = [...upcomingRangeItems]
		.sort(compareByPrimaryDate)
		.filter(isUpcoming);
	const prefetchItem = (itemId: Id<"items">) => {
		void queryClient.prefetchQuery(convexQuery(api.items.getById, { itemId }));
	};
	const openCreateDrawer = () => setDrawerState({ type: "create" });

	return (
		<div className="space-y-4">
			<HeaderActions>
				<Button onClick={openCreateDrawer} size="sm" className="gap-1.5">
					<Plus className="h-4 w-4" />
					Create item
				</Button>
			</HeaderActions>

			<div className="grid gap-4 lg:grid-cols-3">
				<div className="lg:col-span-2">
					<CandidateQueue
						candidates={candidates}
						onOpenCandidate={(candidate) =>
							setDrawerState({ type: "candidate", candidate })
						}
					/>
				</div>

				<div className="space-y-4">
					<OverdueItems
						items={overdueItems}
						onOpenItem={(itemId) => setDrawerState({ type: "item", itemId })}
						onPrefetchItem={prefetchItem}
						getAssigneeLabel={getAssigneeLabel}
					/>
					<UpcomingItems
						items={upcomingItems}
						onOpenItem={(itemId) => setDrawerState({ type: "item", itemId })}
						onPrefetchItem={prefetchItem}
						getAssigneeLabel={getAssigneeLabel}
					/>
				</div>
			</div>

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
					mode="candidate"
					candidate={drawerState.candidate}
					open
					onOpenChange={(open) => {
						if (!open) setDrawerState({ type: "closed" });
					}}
				/>
			) : drawerState.type === "item" ? (
				<PlanningItemDrawer
					mode="item"
					itemId={drawerState.itemId}
					open
					onOpenChange={(open) => {
						if (!open) setDrawerState({ type: "closed" });
					}}
				/>
			) : drawerState.type === "create" ? (
				<PlanningItemDrawer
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
