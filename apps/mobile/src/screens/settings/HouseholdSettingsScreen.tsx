import type { Id } from "@convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { Text } from "react-native";

import { api } from "@/convex/api";
import type { SheetRef } from "@/design/primitives/Sheet";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { hapticSuccess, hapticWarning } from "@/lib/haptics";

import { HouseholdSettingsSheets } from "./HouseholdSettingsSheets";
import { KidsSettingsGroup } from "./KidsSettingsGroup";
import { MemberRow } from "./MemberRow";
import { PendingInviteRow } from "./PendingInviteRow";
import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";
import { SettingsSubScreen } from "./SettingsSubScreen";
import {
	type DateFormatPreference,
	formatTimezoneLabel,
	getDateFormatLabel,
	getInviteActionMessage,
	isDuplicateInviteError,
	normalizeInviteEmail,
} from "./settingsData";

export const HouseholdSettingsScreen = () => {
	const household = useQuery(api.households.getCurrentHousehold);
	const currentUser = useQuery(api.users.getCurrentUser);
	const updateName = useMutation(api.households.updateName);
	const updateTimezone = useMutation(api.households.updateTimezone);
	const updateDateFormatPreference = useMutation(
		api.households.updateDateFormatPreference,
	);
	const removeMember = useMutation(api.household_members.removeMember);
	const sendInvite = useMutation(api.invites.sendInvite);
	const resendPendingInvite = useMutation(api.invites.resendPendingInvite);
	const revokePendingInvite = useMutation(api.invites.revokePendingInvite);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const currentMembership =
		currentUser && members
			? members.find(({ member }) => member.userId === currentUser._id)
			: undefined;
	const isOwner = currentMembership?.member.role === "owner";
	const pendingInvites = useQuery(
		api.invites.listPendingInvites,
		household && isOwner ? { householdId: household._id } : "skip",
	);
	const editNameRef = useRef<SheetRef>(null);
	const editTimezoneRef = useRef<SheetRef>(null);
	const editDateFormatRef = useRef<SheetRef>(null);
	const inviteComposerRef = useRef<SheetRef>(null);
	const [draftName, setDraftName] = useState("");
	const [savingName, setSavingName] = useState(false);
	const [draftTimezone, setDraftTimezone] = useState("UTC");
	const [savingTimezone, setSavingTimezone] = useState(false);
	const [draftDateFormat, setDraftDateFormat] =
		useState<DateFormatPreference>("day_month");
	const [savingDateFormat, setSavingDateFormat] = useState(false);
	const [inviteEmail, setInviteEmail] = useState("");
	const [sendingInvite, setSendingInvite] = useState(false);
	const [inviteFeedback, setInviteFeedback] = useState<string | null>(null);
	const [duplicateEmail, setDuplicateEmail] = useState<string | null>(null);
	const [busyInviteId, setBusyInviteId] = useState<Id<"invites"> | null>(null);
	const [pendingRemoval, setPendingRemoval] = useState<{
		displayName: string;
		userId: Id<"users">;
	} | null>(null);
	const [removingMember, setRemovingMember] = useState(false);
	const visibleMembers = members ?? [];
	const visiblePendingInvites = pendingInvites ?? [];

	useEffect(() => {
		trackEvent("settings_viewed", { tab: "household" });
	}, []);

	const handleSaveName = async () => {
		if (!household || !draftName.trim()) return;
		setSavingName(true);
		try {
			await updateName({ householdId: household._id, name: draftName });
			trackEvent("household_name_updated");
			hapticSuccess();
			editNameRef.current?.dismiss();
		} catch (error) {
			console.warn("Household name update failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setSavingName(false);
		}
	};

	const handleSaveTimezone = async () => {
		if (!household) return;
		setSavingTimezone(true);
		try {
			await updateTimezone({
				householdId: household._id,
				timezone: draftTimezone,
			});
			trackEvent("household_timezone_updated");
			hapticSuccess();
			editTimezoneRef.current?.dismiss();
		} catch (error) {
			console.warn("Household timezone update failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setSavingTimezone(false);
		}
	};

	const handleSaveDateFormat = async () => {
		if (!household) return;
		setSavingDateFormat(true);
		try {
			await updateDateFormatPreference({
				householdId: household._id,
				dateFormatPreference: draftDateFormat,
			});
			trackEvent("household_date_format_updated");
			hapticSuccess();
			editDateFormatRef.current?.dismiss();
		} catch (error) {
			console.warn("Household date format update failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setSavingDateFormat(false);
		}
	};

	const handleSendInvite = async () => {
		if (!household || !inviteEmail.trim()) return;
		setSendingInvite(true);
		setInviteFeedback(null);
		setDuplicateEmail(null);
		try {
			const email = inviteEmail.trim();
			await sendInvite({ householdId: household._id, email, role: "member" });
			trackEvent("invite_sent", { householdId: household._id });
			hapticSuccess();
			setInviteFeedback(`Invite sent to ${email}.`);
			setInviteEmail("");
			inviteComposerRef.current?.dismiss();
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to send invite.";
			setInviteFeedback(getInviteActionMessage(message));
			if (isDuplicateInviteError(message)) {
				setDuplicateEmail(normalizeInviteEmail(inviteEmail));
				inviteComposerRef.current?.dismiss();
			}
			console.warn("Send invite failed", { error: message });
		} finally {
			setSendingInvite(false);
		}
	};

	const handleResendInvite = async (inviteId: Id<"invites">) => {
		if (!household) return;
		setBusyInviteId(inviteId);
		setInviteFeedback(null);
		try {
			await resendPendingInvite({ householdId: household._id, inviteId });
			trackEvent("invite_resent", { householdId: household._id });
			hapticSuccess();
			setInviteFeedback("Invite resent. The expiry was extended.");
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to resend invite.";
			setInviteFeedback(getInviteActionMessage(message));
			console.warn("Resend invite failed", { error: message });
		} finally {
			setBusyInviteId(null);
		}
	};

	const handleRevokeInvite = async (inviteId: Id<"invites">) => {
		if (!household) return;
		setBusyInviteId(inviteId);
		setInviteFeedback(null);
		try {
			await revokePendingInvite({ householdId: household._id, inviteId });
			trackEvent("invite_revoked", { householdId: household._id });
			hapticWarning();
			setInviteFeedback("Invite canceled.");
			setDuplicateEmail(null);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to cancel invite.";
			setInviteFeedback(getInviteActionMessage(message));
			console.warn("Revoke invite failed", { error: message });
		} finally {
			setBusyInviteId(null);
		}
	};

	const handleConfirmRemove = async () => {
		if (!household || !pendingRemoval) return;
		setRemovingMember(true);
		try {
			await removeMember({
				householdId: household._id,
				targetUserId: pendingRemoval.userId,
			});
			trackEvent("member_removed", { householdId: household._id });
			hapticWarning();
			setPendingRemoval(null);
		} catch (error) {
			console.warn("Remove member failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setRemovingMember(false);
		}
	};

	return (
		<SettingsSubScreen>
			<SettingsGroup title="Details">
				<SettingsRow
					label="Name"
					value={
						household === undefined
							? "Loading"
							: (household?.name ?? "No household")
					}
					disabled={!isOwner || !household}
					showChevron={isOwner}
					onPress={
						isOwner && household
							? () => {
									setDraftName(household.name);
									editNameRef.current?.present();
								}
							: undefined
					}
				/>
				<SettingsRow
					label="Timezone"
					value={
						household === undefined
							? "Loading"
							: formatTimezoneLabel(household?.timezone ?? "UTC")
					}
					disabled={!isOwner || !household}
					showChevron={isOwner}
					onPress={
						isOwner && household
							? () => {
									setDraftTimezone(household.timezone);
									editTimezoneRef.current?.present();
								}
							: undefined
					}
				/>
				<SettingsRow
					label="Date format"
					value={
						household === undefined
							? "Loading"
							: getDateFormatLabel(
									household?.dateFormatPreference === "month_day"
										? "month_day"
										: "day_month",
								)
					}
					disabled={!isOwner || !household}
					showChevron={isOwner}
					onPress={
						isOwner && household
							? () => {
									setDraftDateFormat(
										household.dateFormatPreference === "month_day"
											? "month_day"
											: "day_month",
									);
									editDateFormatRef.current?.present();
								}
							: undefined
					}
				/>
			</SettingsGroup>

			{household ? <KidsSettingsGroup householdId={household._id} /> : null}

			<SettingsGroup
				title={`Members · ${members === undefined ? "…" : visibleMembers.length}`}
				footer="Members share a single inbox, calendar, and notification preferences."
			>
				{members === undefined ? (
					<SettingsRow label="Loading members" />
				) : (
					visibleMembers.map(({ member, user }) => (
						<MemberRow
							key={member._id}
							currentUserId={currentUser?._id}
							isOwner={isOwner}
							member={member}
							user={user}
							onRemove={(userId, displayName) =>
								setPendingRemoval({ userId, displayName })
							}
						/>
					))
				)}
				{isOwner ? (
					<SettingsRow
						icon="plus"
						iconBackground={mixColor(solenneColors.sage, 0.16)}
						iconColor={solenneColors.sageDark}
						label="Invite member"
						description="Send a household invite by email."
						tone="accent"
						onPress={() => {
							setInviteEmail("");
							inviteComposerRef.current?.present();
						}}
					/>
				) : null}
			</SettingsGroup>

			{isOwner ? (
				<SettingsGroup title="Pending invites">
					{pendingInvites === undefined ? (
						<SettingsRow label="Loading invites" />
					) : visiblePendingInvites.length > 0 ? (
						visiblePendingInvites.map((invite) => (
							<PendingInviteRow
								key={invite.inviteId}
								busy={busyInviteId === invite.inviteId}
								duplicate={
									duplicateEmail !== null &&
									invite.email !== undefined &&
									normalizeInviteEmail(invite.email) === duplicateEmail
								}
								email={invite.email}
								expiresAt={invite.expiresAt}
								inviteId={invite.inviteId}
								onResend={handleResendInvite}
								onRevoke={handleRevokeInvite}
							/>
						))
					) : (
						<SettingsRow label="No pending invitations" />
					)}
				</SettingsGroup>
			) : null}
			{inviteFeedback ? (
				<Text className="text-espresso-50 font-body text-[12px] leading-[16px] px-3">
					{inviteFeedback}
				</Text>
			) : null}

			<HouseholdSettingsSheets
				editNameRef={editNameRef}
				editTimezoneRef={editTimezoneRef}
				editDateFormatRef={editDateFormatRef}
				inviteComposerRef={inviteComposerRef}
				draftName={draftName}
				draftTimezone={draftTimezone}
				draftDateFormat={draftDateFormat}
				inviteEmail={inviteEmail}
				savingName={savingName}
				savingTimezone={savingTimezone}
				savingDateFormat={savingDateFormat}
				sendingInvite={sendingInvite}
				pendingRemoval={pendingRemoval}
				removingMember={removingMember}
				onDraftNameChange={setDraftName}
				onDraftTimezoneChange={setDraftTimezone}
				onDraftDateFormatChange={setDraftDateFormat}
				onInviteEmailChange={setInviteEmail}
				onSaveName={handleSaveName}
				onSaveTimezone={handleSaveTimezone}
				onSaveDateFormat={handleSaveDateFormat}
				onSendInvite={handleSendInvite}
				onCancelInvite={() => {
					setDuplicateEmail(null);
					inviteComposerRef.current?.dismiss();
				}}
				onRemovalOpenChange={(open) => {
					if (!open && !removingMember) setPendingRemoval(null);
				}}
				onConfirmRemove={handleConfirmRemove}
			/>
		</SettingsSubScreen>
	);
};
