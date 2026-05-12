import { Text, View } from "react-native";

import { typography } from "@/design/typography";
import { trackEvent } from "@/lib/analytics";

import { AssigneeFilterToggle } from "./AssigneeFilterToggle";
import { CandidateSection } from "./inbox/CandidateSection";
import { FirstCandidateBanner } from "./inbox/FirstCandidateBanner";
import { ForwardingHint } from "./inbox/ForwardingHint";
import { MobileInboxSections } from "./inbox/MobileInboxSections";
import { useMobileInboxController } from "./useMobileInboxController";

export const InboxScreen = () => {
	const {
		assigneeFilter,
		buildOpenActions,
		buildReopenActions,
		busyCandidateId,
		candidateFilter,
		candidates,
		error,
		filterEmptyLabel,
		forwardingInbox,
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
		openCandidateTaskSheet,
		openInboxItem,
		otherMembers,
		setCandidateFilter,
		setIsFirstCandidateBannerDismissed,
		showAssigneeFilter,
		showFilterEmptyNotice,
		showFirstCandidateBanner,
	} = useMobileInboxController();

	if (isLoading || candidates === undefined) {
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
							onDismiss={() => setIsFirstCandidateBannerDismissed(true)}
						/>
					) : null}
					<CandidateSection
						candidates={candidates}
						filter={candidateFilter}
						onFilterChange={setCandidateFilter}
						busyCandidateId={busyCandidateId}
						onOpen={(candidate) => {
							trackEvent("inbox_candidate_opened", {
								itemType: candidate.itemType,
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

			{showAssigneeFilter ? (
				<View className="gap-2">
					<Text className="text-espresso-50 font-body-medium text-[12px] leading-[16px]">
						Assigned to
					</Text>
					<AssigneeFilterToggle
						value={assigneeFilter}
						otherMembers={otherMembers}
						onChange={handleAssigneeFilterChange}
						accessibilityLabel="Filter inbox by assignee"
					/>
				</View>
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
						Forward a school or household email to Solenne, or create an item
						manually.
					</Text>
				</View>
			) : null}

			{showFilterEmptyNotice ? (
				<View className="rounded-lg border border-oat bg-oat-light px-3 py-3">
					<Text className="text-espresso font-body-bold text-[14px] leading-[19px]">
						{filterEmptyLabel}
					</Text>
					<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
						Switch to Everyone to see all household items.
					</Text>
				</View>
			) : null}

			<MobileInboxSections
				groups={groups}
				getAssigneeLabel={getAssigneeLabel}
				isMine={isMine}
				onOpenItem={openInboxItem}
				buildOpenActions={buildOpenActions}
				buildReopenActions={buildReopenActions}
			/>
		</View>
	);
};
