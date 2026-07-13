import { Navigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { AssigneeFilterToggle } from "@/components/AssigneeFilterToggle";
import { BillingWritePromptDialog } from "@/components/billing/BillingWritePromptDialog";
import { KidFilterChips } from "@/components/kids/KidFilterChips";
import { KidTagsValueProvider } from "@/lib/kidTags";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { LoadingScreen } from "../../LoadingScreen";
import { ActivationChecklist } from "./ActivationChecklist";
import { CandidateQueue } from "./CandidateQueue";
import { FirstCandidateBanner } from "./FirstCandidateBanner";
import { InboxCapNotice } from "./InboxCapNotice";
import { InboxEmptyState } from "./InboxEmptyState";
import { InboxForwardingHint } from "./InboxForwardingHint";
import { InboxPlanningDrawerHost } from "./InboxPlanningDrawerHost";
import { InboxSearchInput } from "./InboxSearchInput";
import { InboxSearchResults } from "./InboxSearchResults";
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
		handleKidFilterChange,
		kidFilter,
		kidTags,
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
	} = useOperationalInboxController();
	const [searchText, setSearchText] = useState("");
	const debouncedSearchText = useDebouncedValue(searchText.trim());
	const isSearching = debouncedSearchText.length > 0;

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

	const clearEmptyFilters = () => {
		if (loadedState.filterEmptyResetTarget !== "kid") {
			handleAssigneeFilterChange("everyone");
		}
		if (loadedState.filterEmptyResetTarget !== "assignee") {
			handleKidFilterChange("all");
		}
	};

	return (
		<KidTagsValueProvider value={kidTags}>
			<div className="mx-auto w-full max-w-6xl space-y-6 pb-24 lg:pb-0">
				<InboxForwardingHint
					householdId={household._id}
					onCreateItem={openCreateDrawer}
				/>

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

				{loadedState.isInboxEmpty || isSearching ? null : (
					<div data-tour-id="tour-candidate-queue" className="space-y-3">
						{loadedState.showFirstCandidateBanner ? (
							<FirstCandidateBanner
								onDismiss={() => setIsFirstCandidateBannerDismissed(true)}
							/>
						) : null}
						<CandidateQueue
							candidates={loadedState.visibleCandidates}
							ensureCanWrite={writeGate.ensureCanWrite}
							handleWriteError={writeGate.handleWriteError}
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
					{loadedState.isInboxEmpty ? null : (
						<div className="flex flex-col gap-3 px-1 sm:flex-row sm:items-center sm:justify-end">
							{!isSearching ? (
								<KidFilterChips
									value={kidFilter}
									onChange={handleKidFilterChange}
									ariaLabel="Filter inbox by kid"
								/>
							) : null}
							{loadedState.showAssigneeFilter && !isSearching ? (
								<AssigneeFilterToggle
									value={assigneeFilter}
									otherMembers={loadedState.otherMembers}
									onChange={handleAssigneeFilterChange}
									ariaLabel="Filter inbox by assignee"
								/>
							) : null}
							<InboxSearchInput value={searchText} onChange={setSearchText} />
						</div>
					)}
					{loadedState.showFilterEmptyNotice && !isSearching ? (
						<div className="rounded-xl border border-dashed border-stone/60 px-5 py-4 text-center">
							<p className="m-0 text-sm text-espresso-50">
								{loadedState.filterEmptyLabel}{" "}
								<button
									type="button"
									onClick={clearEmptyFilters}
									className="cursor-pointer border-none bg-transparent p-0 text-sm font-medium text-sage-dark underline"
								>
									{loadedState.filterEmptyActionLabel}
								</button>{" "}
								to see all items.
							</p>
						</div>
					) : null}
					{isSearching ? (
						<InboxSearchResults
							householdId={household._id}
							searchText={debouncedSearchText}
							getAssigneeLabel={getAssigneeLabel}
							getIsMine={getIsMine}
							onOpenItem={openItem}
							onPrefetchItem={prefetchItem}
						/>
					) : (
						<OperationalInboxSections
							sections={loadedState.sections}
							getAssigneeLabel={getAssigneeLabel}
							getIsMine={getIsMine}
							onOpenItem={openItem}
							onPrefetchItem={prefetchItem}
							buildOpenActions={buildOpenActions}
							buildReopenActions={buildReopenActions}
						/>
					)}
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
				<BillingWritePromptDialog
					prompt={writeGate.prompt}
					onClose={writeGate.closePrompt}
					onCta={writeGate.openBilling}
				/>
			</div>
		</KidTagsValueProvider>
	);
};
