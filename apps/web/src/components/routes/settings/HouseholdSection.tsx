import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trackEvent } from "../../../lib/analytics";
import {
	getInviteActionMessage,
	type PendingInviteView,
} from "../../../lib/invites";
import { log } from "../../../lib/logger";
import { PendingInviteList } from "../dashboard/PendingInviteList";

const MEMBER_COLORS = ["#5b8c6d", "#4a7fb5", "#8b6ba8", "#d4930d", "#d95f2b"];

function getInitials(name: string | undefined | null): string {
	if (!name) return "?";
	return name
		.trim()
		.split(/\s+/)
		.map((part) => part[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();
}

export function HouseholdSection() {
	const household = useQuery(api.households.getCurrentHousehold);
	const currentUser = useQuery(api.users.getCurrentUser);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const pendingInvites = useQuery(
		api.invites.listPendingInvites,
		household ? { householdId: household._id } : "skip",
	) as PendingInviteView[] | undefined;
	const updateName = useMutation(api.households.updateName);
	const removeMember = useMutation(api.household_members.removeMember);
	const resendPendingInvite = useMutation(api.invites.resendPendingInvite);
	const revokePendingInvite = useMutation(api.invites.revokePendingInvite);

	const [editingName, setEditingName] = useState(false);
	const [nameValue, setNameValue] = useState("");
	const [savingName, setSavingName] = useState(false);
	const [inviteFeedback, setInviteFeedback] = useState<{
		tone: "error" | "success";
		message: string;
	} | null>(null);
	const [busyInviteId, setBusyInviteId] = useState<Id<"invites"> | null>(null);
	const [copiedInviteId, setCopiedInviteId] = useState<Id<"invites"> | null>(
		null,
	);

	if (!household || !members || !currentUser) return null;

	const currentMembership = members.find(
		(m) => m.member.userId === currentUser._id,
	);
	const isOwner = currentMembership?.member.role === "owner";

	const handleEditName = () => {
		setNameValue(household.name);
		setEditingName(true);
	};

	const handleSaveName = async () => {
		if (!nameValue.trim()) return;
		setSavingName(true);
		try {
			await updateName({ householdId: household._id, name: nameValue });
			trackEvent("household_name_updated");
			setEditingName(false);
		} catch (err) {
			log.error("Household name update failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setSavingName(false);
		}
	};

	const handleRemoveMember = async (targetUserId: Id<"users">) => {
		try {
			await removeMember({ householdId: household._id, targetUserId });
			trackEvent("member_removed", { householdId: household._id });
		} catch (err) {
			log.error("Remove member failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		}
	};

	const handleCopyLink = (invite: PendingInviteView) => {
		const inviteLink = `${window.location.origin}/onboarding?token=${encodeURIComponent(invite.token)}`;
		navigator.clipboard.writeText(inviteLink);
		setCopiedInviteId(invite.inviteId);
		setTimeout(() => setCopiedInviteId(null), 2000);
	};

	const handleResendInvite = async (inviteId: Id<"invites">) => {
		setInviteFeedback(null);
		setBusyInviteId(inviteId);
		try {
			await resendPendingInvite({ householdId: household._id, inviteId });
			setInviteFeedback({
				tone: "success",
				message:
					"Invite resent. The existing link stays valid, and the expiry was extended.",
			});
		} catch (err) {
			const rawMessage =
				err instanceof Error ? err.message : "Failed to resend invite.";
			setInviteFeedback({
				tone: "error",
				message: getInviteActionMessage(rawMessage),
			});
			log.error("Resend invite failed", { message: rawMessage });
		} finally {
			setBusyInviteId(null);
		}
	};

	const handleRevokeInvite = async (inviteId: Id<"invites">) => {
		setInviteFeedback(null);
		setBusyInviteId(inviteId);
		try {
			await revokePendingInvite({ householdId: household._id, inviteId });
			setInviteFeedback({
				tone: "success",
				message:
					"Invite revoked. You can send a new invite whenever you're ready.",
			});
		} catch (err) {
			const rawMessage =
				err instanceof Error ? err.message : "Failed to revoke invite.";
			setInviteFeedback({
				tone: "error",
				message: getInviteActionMessage(rawMessage),
			});
			log.error("Revoke invite failed", { message: rawMessage });
		} finally {
			setBusyInviteId(null);
		}
	};

	const showPendingInvites =
		isOwner && pendingInvites && pendingInvites.length > 0;

	return (
		<section>
			<div className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--solenne-text-muted)] mb-2 pl-1">
				Household
			</div>
			<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] shadow-[var(--solenne-card-shadow)] overflow-hidden">
				{/* Household name */}
				<div className="flex justify-between items-center px-4 md:px-[18px] py-3.5 border-b border-[var(--border)]">
					<div className="flex items-center gap-3 flex-1 min-w-0">
						<div className="w-[34px] h-[34px] rounded-[9px] bg-[var(--muted)] flex items-center justify-center text-base flex-shrink-0">
							🏠
						</div>
						{editingName ? (
							<div className="flex gap-2 flex-1">
								<Input
									value={nameValue}
									onChange={(e) => setNameValue(e.target.value)}
									autoFocus
									className="bg-[var(--background)] border-[var(--border)] h-8 text-sm"
									onKeyDown={(e) => {
										if (e.key === "Enter") void handleSaveName();
										if (e.key === "Escape") setEditingName(false);
									}}
								/>
								<Button
									type="button"
									size="sm"
									onClick={() => void handleSaveName()}
									disabled={savingName}
									className="bg-[var(--solenne-accent)] hover:bg-[var(--solenne-accent-hover)] text-white font-display text-xs h-8"
								>
									{savingName ? "…" : "Save"}
								</Button>
								<Button
									type="button"
									size="sm"
									variant="outline"
									onClick={() => setEditingName(false)}
									className="font-display text-xs h-8"
								>
									Cancel
								</Button>
							</div>
						) : (
							<div className="flex items-center gap-2 min-w-0">
								<div>
									<div className="font-display font-medium text-sm">Name</div>
									<div className="text-xs text-[var(--solenne-text-muted)]">
										{household.name}
									</div>
								</div>
							</div>
						)}
					</div>
					{!editingName && isOwner && (
						<button
							type="button"
							className="text-[var(--solenne-text-faint)] text-lg cursor-pointer"
							onClick={handleEditName}
						>
							›
						</button>
					)}
				</div>

				{/* Members */}
				{members.map(({ member, user }, i) => (
					<div
						key={member._id}
						className="flex justify-between items-center px-4 md:px-[18px] py-3.5 border-b border-[var(--border)] last:border-b-0"
					>
						<div className="flex items-center gap-3">
							<div
								className="w-[34px] h-[34px] rounded-full flex items-center justify-center font-display font-bold text-xs text-white"
								style={{ background: MEMBER_COLORS[i % MEMBER_COLORS.length] }}
							>
								{getInitials(user?.name)}
							</div>
							<div>
								<div className="font-display font-medium text-sm">
									{user?.name ?? user?.email ?? "Unknown"}
								</div>
								<div className="text-xs text-[var(--solenne-text-muted)]">
									{member.role === "owner" ? "Owner" : "Member"}
								</div>
							</div>
						</div>
						{isOwner && member.userId !== currentUser._id && (
							<button
								type="button"
								className="font-display text-xs text-[var(--solenne-danger)] hover:text-[var(--solenne-danger)] cursor-pointer"
								onClick={() => void handleRemoveMember(member.userId)}
							>
								Remove
							</button>
						)}
					</div>
				))}
				{showPendingInvites && (
					<div className="px-4 md:px-[18px] py-4 border-t border-[var(--border)]">
						{inviteFeedback && (
							<p
								className={
									inviteFeedback.tone === "error"
										? "text-destructive text-sm mb-3"
										: "text-sm text-[var(--solenne-text-muted)] mb-3"
								}
							>
								{inviteFeedback.message}
							</p>
						)}
						<PendingInviteList
							invites={pendingInvites}
							duplicateEmail={null}
							busyInviteId={busyInviteId}
							copiedInviteId={copiedInviteId}
							onCopyLink={handleCopyLink}
							onResend={handleResendInvite}
							onRevoke={handleRevokeInvite}
						/>
					</div>
				)}
			</div>
		</section>
	);
}
