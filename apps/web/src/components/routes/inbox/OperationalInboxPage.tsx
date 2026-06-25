import { Navigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AssigneeFilterToggle } from "@/components/AssigneeFilterToggle";
import { LoadingScreen } from "../../LoadingScreen";
import { ActivationChecklist } from "./ActivationChecklist";
import { CandidateQueue } from "./CandidateQueue";
import { FirstCandidateBanner } from "./FirstCandidateBanner";
import { InboxCapNotice } from "./InboxCapNotice";
import { InboxEmptyState } from "./InboxEmptyState";
import { InboxForwardingHint } from "./InboxForwardingHint";
import { InboxPlanningDrawerHost } from "./InboxPlanningDrawerHost";
import { InboxReadOnlyNotice } from "./InboxReadOnlyNotice";
import { OperationalInboxSections } from "./OperationalInboxSections";
import { useOperationalInboxController } from "./useOperationalInboxController";

export const OperationalInboxPage = () => {
	const {
		assigneeFilter,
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
	} = useOperationalInboxController();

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

	if (isLoading || !household || !loadedState) {
		return <LoadingScreen />;
	}

	return (
		<div className="mx-auto w-full max-w-6xl space-y-6 pb-24 lg:pb-0">
			<InboxForwardingHint
				householdId={household._id}
				onCreateItem={openCreateDrawer}
			/>

			<InboxReadOnlyNotice householdId={household._id} />

			<InboxCapNotice householdId={household._id} />

			{loadedState.showActivationChecklist ? (
				<ActivationChecklist
					forwardingAddress={loadedState.forwardingAddress}
					hasReceivedEmail={loadedState.hasReceivedEmail}
					hasApprovedItem={loadedState.hasApprovedItem}
					hasHouseholdPartner={loadedState.hasHouseholdPartner}
					onDismiss={() => setIsChecklistDismissedLocally(true)}
				/>
			) : null}

			{loadedState.isInboxEmpty ? null : (
				<div data-tour-id="tour-candidate-queue" className="space-y-3">
					{loadedState.showFirstCandidateBanner ? (
						<FirstCandidateBanner
							onDismiss={() => setIsFirstCandidateBannerDismissed(true)}
						/>
					) : null}
					<CandidateQueue
						candidates={loadedState.visibleCandidates}
						onOpenCandidate={(candidate) =>
							setDrawerState({ type: "candidate", candidate })
						}
					/>
				</div>
			)}

			<div data-tour-id="tour-inbox-sections" className="space-y-6">
				{loadedState.isInboxEmpty ? (
					<InboxEmptyState hasReceivedEmail={loadedState.hasReceivedEmail} />
				) : null}
				{loadedState.showAssigneeFilter && !loadedState.isInboxEmpty ? (
					<div className="flex items-center justify-end px-1">
						<AssigneeFilterToggle
							value={assigneeFilter}
							otherMembers={loadedState.otherMembers}
							onChange={handleAssigneeFilterChange}
							ariaLabel="Filter inbox by assignee"
						/>
					</div>
				) : null}
				{loadedState.showFilterEmptyNotice ? (
					<div className="rounded-xl border border-dashed border-stone/60 px-5 py-4 text-center">
						<p className="m-0 text-sm text-espresso-50">
							{loadedState.filterEmptyLabel} Switch to{" "}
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
				<OperationalInboxSections
					sections={loadedState.sections}
					getAssigneeLabel={getAssigneeLabel}
					getIsMine={getIsMine}
					onOpenItem={openItem}
					onPrefetchItem={prefetchItem}
					buildOpenActions={buildOpenActions}
					buildReopenActions={buildReopenActions}
				/>
			</div>

			<button
				type="button"
				aria-label="Create item"
				onClick={openCreateDrawer}
				className="fixed bottom-5 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full border-none bg-sage text-surface shadow-lg transition-colors hover:bg-sage-dark lg:hidden"
			>
				<Plus className="h-6 w-6" />
			</button>

			<InboxPlanningDrawerHost
				drawerState={drawerState}
				householdId={household._id}
				onClose={closeDrawer}
			/>
		</div>
	);
};
