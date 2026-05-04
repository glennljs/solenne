import { StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import type { Id } from "@convex/_generated/dataModel";
import { useEffect, useState } from "react";

import { api } from "@/convex/api";
import {
	AlertDialog,
	Avatar,
	Badge,
	Button,
	Input,
	Select,
	Sheet
} from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneSpacing } from "@/design/tokens";

import { SettingsGroup, SettingsRow, SettingsSubScreen } from "./components";
import {
	formatTimezoneLabel,
	getInviteActionMessage,
	isDuplicateInviteError,
	normalizeInviteEmail,
	TIMEZONES
} from "./settingsData";

const initialsFor = (name: string) =>
	name
		.split(/\s+/)
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();

export const HouseholdSettingsScreen = () => {
	const household = useQuery(api.households.getCurrentHousehold);
	const currentUser = useQuery(api.users.getCurrentUser);
	const updateName = useMutation(api.households.updateName);
	const updateTimezone = useMutation(api.households.updateTimezone);
	const removeMember = useMutation(api.household_members.removeMember);
	const sendInvite = useMutation(api.invites.sendInvite);
	const resendPendingInvite = useMutation(api.invites.resendPendingInvite);
	const revokePendingInvite = useMutation(api.invites.revokePendingInvite);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip"
	);
	const currentMembership =
		currentUser && members
			? members.find(({ member }) => member.userId === currentUser._id)
			: undefined;
	const isOwner = currentMembership?.member.role === "owner";
	const pendingInvites = useQuery(
		api.invites.listPendingInvites,
		household && isOwner ? { householdId: household._id } : "skip"
	);
	const [editingName, setEditingName] = useState(false);
	const [draftName, setDraftName] = useState("");
	const [savingName, setSavingName] = useState(false);
	const [editingTimezone, setEditingTimezone] = useState(false);
	const [draftTimezone, setDraftTimezone] = useState("UTC");
	const [savingTimezone, setSavingTimezone] = useState(false);
	const [inviteComposerOpen, setInviteComposerOpen] = useState(false);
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
		if (editingName || !household) return;
		setDraftName(household.name);
	}, [editingName, household]);

	useEffect(() => {
		if (editingTimezone || !household) return;
		setDraftTimezone(household.timezone);
	}, [editingTimezone, household]);

	const handleSaveName = async () => {
		if (!household || !draftName.trim()) return;
		setSavingName(true);
		try {
			await updateName({ householdId: household._id, name: draftName });
			setEditingName(false);
		} catch (error) {
			console.warn("Household name update failed", {
				error: error instanceof Error ? error.message : String(error)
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
				timezone: draftTimezone
			});
			setEditingTimezone(false);
		} catch (error) {
			console.warn("Household timezone update failed", {
				error: error instanceof Error ? error.message : String(error)
			});
		} finally {
			setSavingTimezone(false);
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
			setInviteFeedback(`Invite sent to ${email}.`);
			setInviteEmail("");
			setInviteComposerOpen(false);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to send invite.";
			setInviteFeedback(getInviteActionMessage(message));
			if (isDuplicateInviteError(message)) {
				setDuplicateEmail(normalizeInviteEmail(inviteEmail));
				setInviteComposerOpen(false);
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
				targetUserId: pendingRemoval.userId
			});
			setPendingRemoval(null);
		} catch (error) {
			console.warn("Remove member failed", {
				error: error instanceof Error ? error.message : String(error)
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
						household === undefined ? "Loading" : household?.name ?? "No household"
					}
					disabled={!isOwner || !household}
					showChevron={isOwner}
					onPress={isOwner && household ? () => setEditingName(true) : undefined}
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
						isOwner && household ? () => setEditingTimezone(true) : undefined
					}
				/>
			</SettingsGroup>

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
						onPress={() => setInviteComposerOpen(true)}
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
				<Text style={styles.feedback}>{inviteFeedback}</Text>
			) : null}

			<Sheet
				open={editingName}
				title="Household name"
				onOpenChange={(open) => {
					if (!savingName) setEditingName(open);
				}}
			>
				<View style={styles.sheetBody}>
					<Input
						editable={!savingName}
						onChangeText={setDraftName}
						placeholder="Household name"
						returnKeyType="done"
						value={draftName}
					/>
					<Text style={styles.sheetHelp}>Visible to all household members.</Text>
					<SheetActions
						disabled={savingName}
						saving={savingName}
						onCancel={() => setEditingName(false)}
						onSave={handleSaveName}
					/>
				</View>
			</Sheet>
			<Sheet
				open={editingTimezone}
				title="Household timezone"
				onOpenChange={(open) => {
					if (!savingTimezone) setEditingTimezone(open);
				}}
			>
				<View style={styles.sheetBody}>
					<Select
						label="Timezone"
						options={TIMEZONES.map((timezone) => ({
							label: formatTimezoneLabel(timezone),
							value: timezone
						}))}
						value={draftTimezone}
						onValueChange={setDraftTimezone}
					/>
					<Text style={styles.sheetHelp}>
						Used when Solenne reads dates from forwarded mail.
					</Text>
					<SheetActions
						disabled={savingTimezone}
						saving={savingTimezone}
						onCancel={() => setEditingTimezone(false)}
						onSave={handleSaveTimezone}
					/>
				</View>
			</Sheet>
			<Sheet
				open={inviteComposerOpen}
				title="Invite member"
				onOpenChange={(open) => {
					if (!sendingInvite) setInviteComposerOpen(open);
				}}
			>
				<View style={styles.sheetBody}>
					<Input
						autoCapitalize="none"
						autoCorrect={false}
						editable={!sendingInvite}
						inputMode="email"
						keyboardType="email-address"
						onChangeText={setInviteEmail}
						placeholder="member@example.com"
						value={inviteEmail}
					/>
					<Text style={styles.sheetHelp}>
						Invited members can access the shared inbox and calendar.
					</Text>
					<SheetActions
						disabled={sendingInvite || !inviteEmail.trim()}
						saving={sendingInvite}
						saveLabel="Send invite"
						onCancel={() => {
							setInviteComposerOpen(false);
							setInviteEmail("");
							setDuplicateEmail(null);
						}}
						onSave={handleSendInvite}
					/>
				</View>
			</Sheet>
			<AlertDialog
				open={pendingRemoval !== null}
				onOpenChange={(open) => {
					if (!open && !removingMember) setPendingRemoval(null);
				}}
				title="Remove member?"
				description={
					pendingRemoval
						? `${pendingRemoval.displayName} will lose access to this household. You can invite them again later.`
						: "This member will lose access to this household."
				}
				confirmLabel={removingMember ? "Removing" : "Remove"}
				onConfirm={() => {
					void handleConfirmRemove();
				}}
			/>
		</SettingsSubScreen>
	);
};

type MemberRowProps = {
	member: {
		role: "owner" | "member";
		userId: Id<"users">;
		userEmail?: string;
		userName?: string;
	};
	currentUserId?: Id<"users">;
	isOwner: boolean;
	user: {
		email?: string;
		name?: string;
	};
	onRemove: (userId: Id<"users">, displayName: string) => void;
};

const MemberRow = ({
	currentUserId,
	isOwner,
	member,
	onRemove,
	user
}: MemberRowProps) => {
	const name = user.name ?? member.userName ?? user.email ?? "Household member";
	const email = user.email ?? member.userEmail ?? "No email on file";
	const canRemove = isOwner && member.userId !== currentUserId;

	return (
		<View style={styles.memberRow}>
			<Avatar initials={initialsFor(name)} size="md" />
			<View style={styles.memberBody}>
				<Text style={styles.memberName} numberOfLines={1}>
					{name}
				</Text>
				<Text style={styles.memberEmail} numberOfLines={1}>
					{email}
				</Text>
			</View>
			<Badge tone={member.role === "owner" ? "success" : "neutral"}>
				{member.role}
			</Badge>
			{canRemove ? (
				<Button
					size="sm"
					variant="dangerGhost"
					onPress={() => onRemove(member.userId, name)}
				>
					Remove
				</Button>
			) : null}
		</View>
	);
};

type PendingInviteRowProps = {
	busy: boolean;
	duplicate: boolean;
	email?: string;
	expiresAt: number;
	inviteId: Id<"invites">;
	onResend: (inviteId: Id<"invites">) => void;
	onRevoke: (inviteId: Id<"invites">) => void;
};

const PendingInviteRow = ({
	busy,
	duplicate,
	email,
	expiresAt,
	inviteId,
	onResend,
	onRevoke
}: PendingInviteRowProps) => (
	<View
		style={[
			styles.pendingInvite,
			duplicate ? styles.pendingInviteDuplicate : null
		]}
	>
		<View style={styles.pendingInviteBody}>
			<SettingsRow
				icon="clock"
				iconBackground={mixColor(solenneColors.typePayment, 0.16)}
				iconColor={solenneColors.typePayment}
				label={email ?? "Invite by link"}
				description={`Expires ${new Date(expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
				rightSlot={<Badge tone="warning">pending</Badge>}
			/>
		</View>
		<View style={styles.inviteActions}>
			<Button
				disabled={busy}
				isLoading={busy}
				size="sm"
				style={styles.inviteAction}
				variant="outline"
				onPress={() => {
					void onResend(inviteId);
				}}
			>
				Resend
			</Button>
			<Button
				disabled={busy}
				size="sm"
				style={styles.inviteAction}
				variant="dangerGhost"
				onPress={() => {
					void onRevoke(inviteId);
				}}
			>
				Revoke
			</Button>
		</View>
	</View>
);

type SheetActionsProps = {
	disabled?: boolean;
	onCancel: () => void;
	onSave: () => void;
	saveLabel?: string;
	saving?: boolean;
};

const SheetActions = ({
	disabled,
	onCancel,
	onSave,
	saveLabel = "Save",
	saving
}: SheetActionsProps) => (
	<View style={styles.sheetActions}>
		<Button
			disabled={saving}
			size="sm"
			style={styles.sheetAction}
			variant="ghost"
			onPress={onCancel}
		>
			Cancel
		</Button>
		<Button
			disabled={disabled}
			isLoading={saving}
			size="sm"
			style={styles.sheetAction}
			onPress={() => {
				void onSave();
			}}
		>
			{saveLabel}
		</Button>
	</View>
);

const styles = StyleSheet.create({
	memberRow: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[3]
	},
	memberBody: {
		flex: 1,
		gap: 2
	},
	memberName: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 15,
		lineHeight: 20
	},
	memberEmail: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16
	},
	feedback: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16,
		paddingHorizontal: solenneSpacing[3]
	},
	sheetBody: {
		gap: solenneSpacing[3]
	},
	sheetHelp: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16
	},
	sheetActions: {
		flexDirection: "row",
		gap: solenneSpacing[3],
		justifyContent: "flex-end"
	},
	sheetAction: {
		flex: 1
	},
	pendingInvite: {
		backgroundColor: "transparent"
	},
	pendingInviteDuplicate: {
		backgroundColor: mixColor(solenneColors.typePayment, 0.08)
	},
	pendingInviteBody: {
		backgroundColor: "transparent"
	},
	inviteActions: {
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingBottom: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[3]
	},
	inviteAction: {
		flex: 1
	}
});
