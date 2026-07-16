import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import type { SheetRef } from "@/design/primitives/Sheet";
import { mixColor, solenneColors } from "@/design/tokens";
import { typography } from "@/design/typography";
import { trackEvent } from "@/lib/analytics";
import { KidTagsValueProvider } from "@/lib/kidTags";
import { KidFilterChips } from "@/screens/KidFilterChips";
import { KidPickerSheet } from "@/screens/KidPickerSheet";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import { useTaskNavigator } from "@/screens/useTaskNavigator";

import { AssigneeFilterToggle } from "./AssigneeFilterToggle";
import { ActivationChecklist } from "./inbox/ActivationChecklist";
import type { InboxCandidate } from "./inbox/CandidateRow";
import { CandidateSection } from "./inbox/CandidateSection";
import { FirstCandidateBanner } from "./inbox/FirstCandidateBanner";
import { ForwardingHint } from "./inbox/ForwardingHint";
import { MobileInboxSections } from "./inbox/MobileInboxSections";
import { ReadOnlyBanner } from "./inbox/ReadOnlyBanner";
import { SnoozeSheet } from "./inbox/SnoozeSheet";
import { ContextualTip } from "./onboarding/ContextualTip";
import { useMobileInboxController } from "./useMobileInboxController";

type InboxScreenProps = {
	itemId?: string;
	pushEventId?: string;
};

export const InboxScreen = ({ itemId, pushEventId }: InboxScreenProps) => {
	const router = useRouter();
	const { openCreateTask } = useTaskNavigator();
	const {
		assigneeFilter,
		buildOpenActions,
		buildReopenActions,
		busyCandidateId,
		candidateFilter,
		candidates,
		closeSnoozeSheet,
		error,
		filterEmptyHint,
		filterEmptyLabel,
		forwardingInbox,
		getAssigneeLabel,
		groups,
		handleAssigneeFilterChange,
		handleCandidateApprove,
		handleCandidateDismiss,
		handleCandidateKidChange,
		handleKidFilterChange,
		kidFilter,
		kidTags,
		handleSnooze,
		hasApprovedItem,
		hasCandidates,
		hasHouseholdPartner,
		hasItems,
		hasReceivedEmail,
		household,
		isLoading,
		isMine,
		openCandidateTask,
		openInboxItem,
		otherMembers,
		setCandidateFilter,
		setIsFirstCandidateBannerDismissed,
		notificationsChecklistStep,
		showActivationChecklist,
		showAssigneeFilter,
		showFilterEmptyNotice,
		showFirstCandidateBanner,
		snoozeTargetItemId,
	} = useMobileInboxController({ itemId, pushEventId });
	const [isChecklistDismissedLocally, setIsChecklistDismissedLocally] =
		useState(false);
	const kidPickerRef = useRef<SheetRef>(null);
	const [kidPickerCandidate, setKidPickerCandidate] =
		useState<InboxCandidate | null>(null);
	const currentUser = useQuery(api.users.getCurrentUser);
	const access = useQuery(
		api.billing.getAccess,
		household ? { householdId: household._id } : "skip",
	);
	const showReadOnlyBanner =
		Boolean(access?.enforced) && access?.entitlementActive === false;
	const withheldCount = useQuery(
		api.ingestion.getWithheldEmailCount,
		household && showReadOnlyBanner ? { householdId: household._id } : "skip",
	);
	const showApproveTip =
		currentUser !== undefined &&
		currentUser !== null &&
		currentUser.mobileTipApproveSeenAt === undefined &&
		hasItems;
	const onManualCreate = () => {
		trackEvent("inbox_manual_create_opened", { source: "header" });
		openCreateTask({ source: "inbox" });
	};
	const handleCandidateKidPress = (candidate: InboxCandidate) => {
		setKidPickerCandidate(candidate);
		kidPickerRef.current?.present();
	};
	const handleKidPicked = (kidId: Id<"kids"> | null) => {
		if (kidPickerCandidate) {
			void handleCandidateKidChange(kidPickerCandidate._id, kidId);
		}
		kidPickerRef.current?.dismiss();
	};

	if (isLoading || candidates === undefined) {
		return (
			<ScreenScaffold
				header={
					<View className="gap-1">
						<Text style={typography.eyebrow}>Today</Text>
						<Text style={typography.title}>Inbox</Text>
					</View>
				}
			>
				<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
					Loading inbox...
				</Text>
			</ScreenScaffold>
		);
	}

	if (household === null) {
		return (
			<ScreenScaffold header={<Text style={typography.title}>Inbox</Text>}>
				<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
					Create or join a household to start using your inbox.
				</Text>
			</ScreenScaffold>
		);
	}

	const header = (
		<View className="flex-row items-center justify-between gap-3">
			<View className="gap-1">
				<Text style={typography.eyebrow}>Today</Text>
				<Text style={typography.title}>Inbox</Text>
			</View>
			<View className="flex-row items-center gap-2">
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Search items"
					hitSlop={8}
					onPress={() => router.push("/search")}
					className="h-9 w-9 items-center justify-center rounded-full bg-sage-light"
				>
					<Feather name="search" size={15} color={solenneColors.sageDark} />
				</Pressable>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="New task"
					hitSlop={8}
					onPress={onManualCreate}
					className="h-9 flex-row items-center gap-1.5 rounded-full bg-sage-light px-3"
				>
					<Feather name="clipboard" size={15} color={solenneColors.sageDark} />
					<Text className="font-body-medium text-[13px] text-sage-dark">
						New task
					</Text>
				</Pressable>
			</View>
		</View>
	);

	return (
		<KidTagsValueProvider value={kidTags}>
			<ScreenScaffold header={header}>
				<View className="gap-5">
					{showReadOnlyBanner && access ? (
						<ReadOnlyBanner
							status={access.status}
							withheldCount={withheldCount}
						/>
					) : null}

					{forwardingInbox?.forwardingAddress ? (
						<ForwardingHint address={forwardingInbox.forwardingAddress} />
					) : null}

					{showActivationChecklist && !isChecklistDismissedLocally ? (
						<ActivationChecklist
							forwardingAddress={forwardingInbox?.forwardingAddress}
							hasReceivedEmail={hasReceivedEmail}
							hasApprovedItem={hasApprovedItem}
							hasHouseholdPartner={hasHouseholdPartner}
							notificationsStep={notificationsChecklistStep}
							// Before the first email lands the checklist is the only guidance
							// on screen, so it must not be dismissible. Omitting onDismiss
							// hides the dismiss control (see ActivationChecklist).
							onDismiss={
								hasReceivedEmail
									? () => setIsChecklistDismissedLocally(true)
									: undefined
							}
						/>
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
									openCandidateTask(candidate, { source: "inbox" });
								}}
								onApprove={(candidateId) => {
									void handleCandidateApprove(candidateId);
								}}
								onDismiss={(candidateId) => {
									void handleCandidateDismiss(candidateId);
								}}
								onKidPress={handleCandidateKidPress}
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

					{kidTags.multiKid ? (
						<View className="gap-2">
							<Text className="text-espresso-50 font-body-medium text-[12px] leading-[16px]">
								Kids
							</Text>
							<KidFilterChips
								value={kidFilter}
								onChange={handleKidFilterChange}
								accessibilityLabel="Filter inbox by kid"
							/>
						</View>
					) : null}

					{!hasCandidates && !hasItems ? (
						<View
							testID="tour-inbox-sections"
							className="items-center gap-3 rounded-xl border border-dashed px-5 py-8"
							style={{ borderColor: mixColor(solenneColors.sage, 0.28) }}
						>
							<View
								className="items-center justify-center rounded-full"
								style={{
									backgroundColor: mixColor(solenneColors.sage, 0.14),
									height: 44,
									width: 44,
								}}
							>
								<Feather
									name="inbox"
									size={20}
									color={solenneColors.sageDark}
								/>
							</View>
							<View className="gap-1 items-center">
								<Text className="text-espresso font-body-bold text-[16px] leading-[22px] text-center">
									{hasReceivedEmail
										? "You're all caught up"
										: "Forward your first email"}
								</Text>
								<Text className="text-espresso-50 font-body text-[13px] leading-[18px] text-center max-w-[280px]">
									{hasReceivedEmail
										? "Nothing to review right now. New suggestions will appear here as you forward more emails."
										: "Send a permission slip, fee notice, or event invite to the address above — Solenne reads it and posts the dates and to-dos here in seconds."}
								</Text>
							</View>
							<Text className="text-espresso-50 font-body text-[12px] leading-[16px] text-center">
								No email handy? Tap{" "}
								<Text className="text-sage-dark font-body-bold">Ask Sol</Text>{" "}
								below, or{" "}
								<Text className="text-sage-dark font-body-bold">New task</Text>{" "}
								up top to add one yourself.
							</Text>
						</View>
					) : null}

					{showFilterEmptyNotice ? (
						<View className="rounded-lg border border-oat bg-oat-light px-3 py-3">
							<Text className="text-espresso font-body-bold text-[14px] leading-[19px]">
								{filterEmptyLabel}
							</Text>
							<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
								{filterEmptyHint}
							</Text>
						</View>
					) : null}

					<ContextualTip
						tip="approve"
						icon="check"
						title="Quick actions on each item"
						body="Tap an item to mark done or open it for edits."
						visible={showApproveTip}
					/>

					<MobileInboxSections
						groups={groups}
						getAssigneeLabel={getAssigneeLabel}
						isMine={isMine}
						onOpenItem={openInboxItem}
						buildOpenActions={buildOpenActions}
						buildReopenActions={buildReopenActions}
					/>

					<SnoozeSheet
						targetItemId={snoozeTargetItemId}
						onSnooze={(snoozeItemId, preset) =>
							void handleSnooze(snoozeItemId, preset)
						}
						onClose={closeSnoozeSheet}
					/>

					<KidPickerSheet
						ref={kidPickerRef}
						selectedKidId={kidPickerCandidate?.kidId ?? null}
						onSelect={handleKidPicked}
						onDismiss={() => setKidPickerCandidate(null)}
					/>
				</View>
			</ScreenScaffold>
		</KidTagsValueProvider>
	);
};
