import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { type FormEvent, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import {
	getInviteActionMessage,
	isDuplicateInviteError,
	normalizeInviteEmail,
} from "../../../lib/invites";
import { log } from "../../../lib/logger";
import { InviteComposer } from "./InviteComposer";
import { PendingInviteCard } from "./PendingInviteCard";
import { SettingsSection } from "./SettingsSection";

type PendingInvitationsSectionProps = {
	householdId: Id<"households">;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

export const PendingInvitationsSection = ({
	householdId,
	open,
	onOpenChange,
}: PendingInvitationsSectionProps) => {
	const pendingInvites = useQuery(api.invites.listPendingInvites, {
		householdId,
	});
	const sendInvite = useMutation(api.invites.sendInvite);
	const resendPendingInvite = useMutation(api.invites.resendPendingInvite);
	const revokePendingInvite = useMutation(api.invites.revokePendingInvite);
	const [inviteEmail, setInviteEmail] = useState("");
	const [sendingInvite, setSendingInvite] = useState(false);
	const [busyInviteId, setBusyInviteId] = useState<Id<"invites"> | null>(null);
	const [duplicateEmail, setDuplicateEmail] = useState<string | null>(null);
	const [inviteFeedback, setInviteFeedback] = useState<string | null>(null);
	const visiblePendingInvites = pendingInvites ?? [];

	const handleInviteSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setInviteFeedback(null);
		setDuplicateEmail(null);
		setSendingInvite(true);
		try {
			const email = inviteEmail.trim();
			await sendInvite({ householdId, email, role: "member" });
			trackEvent("invite_sent", { householdId });
			setInviteFeedback(`Invite sent to ${email}.`);
			setInviteEmail("");
			onOpenChange(false);
		} catch (err) {
			const rawMessage =
				err instanceof Error ? err.message : "Failed to send invite.";
			setInviteFeedback(getInviteActionMessage(rawMessage));
			if (isDuplicateInviteError(rawMessage)) {
				setDuplicateEmail(normalizeInviteEmail(inviteEmail));
				onOpenChange(true);
			}
			log.error("Send invite failed", { message: rawMessage });
		} finally {
			setSendingInvite(false);
		}
	};

	const handleResendInvite = async (inviteId: Id<"invites">) => {
		setBusyInviteId(inviteId);
		setInviteFeedback(null);
		try {
			await resendPendingInvite({ householdId, inviteId });
			trackEvent("invite_resent", { householdId });
			setInviteFeedback("Invite resent. The expiry was extended.");
		} catch (err) {
			const rawMessage =
				err instanceof Error ? err.message : "Failed to resend invite.";
			setInviteFeedback(getInviteActionMessage(rawMessage));
			log.error("Resend invite failed", { message: rawMessage });
		} finally {
			setBusyInviteId(null);
		}
	};

	const handleRevokeInvite = async (inviteId: Id<"invites">) => {
		setBusyInviteId(inviteId);
		setInviteFeedback(null);
		try {
			await revokePendingInvite({ householdId, inviteId });
			trackEvent("invite_revoked", { householdId });
			setInviteFeedback("Invite canceled.");
			setDuplicateEmail(null);
		} catch (err) {
			const rawMessage =
				err instanceof Error ? err.message : "Failed to cancel invite.";
			setInviteFeedback(getInviteActionMessage(rawMessage));
			log.error("Revoke invite failed", { message: rawMessage });
		} finally {
			setBusyInviteId(null);
		}
	};

	return (
		<SettingsSection title="Pending invitations">
			<div className="rounded-xl border border-oat bg-surface p-5">
				{open ? (
					<InviteComposer
						email={inviteEmail}
						sending={sendingInvite}
						onEmailChange={setInviteEmail}
						onSubmit={handleInviteSubmit}
						onCancel={() => {
							onOpenChange(false);
							setInviteEmail("");
							setDuplicateEmail(null);
						}}
					/>
				) : null}
				{visiblePendingInvites.length > 0 ? (
					<div className="space-y-4">
						{visiblePendingInvites.map((invite) => {
							const isBusy = busyInviteId === invite.inviteId;
							const isDuplicateMatch =
								duplicateEmail !== null &&
								invite.email !== undefined &&
								normalizeInviteEmail(invite.email) === duplicateEmail;
							return (
								<PendingInviteCard
									key={invite.inviteId}
									invite={invite}
									isBusy={isBusy}
									isDuplicateMatch={isDuplicateMatch}
									onResend={handleResendInvite}
									onRevoke={handleRevokeInvite}
								/>
							);
						})}
						{inviteFeedback ? (
							<p className="m-0 text-xs text-espresso-50">{inviteFeedback}</p>
						) : null}
					</div>
				) : (
					<>
						{inviteFeedback ? (
							<p className="m-0 mb-3 text-xs text-espresso-50">
								{inviteFeedback}
							</p>
						) : null}
						<p className="m-0 text-sm text-espresso-50">
							No pending invitations.
						</p>
					</>
				)}
			</div>
		</SettingsSection>
	);
};
