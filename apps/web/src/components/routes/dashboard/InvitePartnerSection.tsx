import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trackEvent } from "../../../lib/analytics";
import {
	getInviteActionMessage,
	isDuplicateInviteError,
	normalizeInviteEmail,
	type PendingInviteView,
} from "../../../lib/invites";
import { log } from "../../../lib/logger";
import { PendingInviteList } from "./PendingInviteList";

interface InvitePartnerSectionProps {
	householdId: Id<"households">;
}

export const InvitePartnerSection = ({
	householdId,
}: InvitePartnerSectionProps) => {
	const pendingInvites = useQuery(api.invites.listPendingInvites, {
		householdId,
	}) as PendingInviteView[] | undefined;
	const sendInvite = useMutation(api.invites.sendInvite);
	const resendPendingInvite = useMutation(api.invites.resendPendingInvite);
	const revokePendingInvite = useMutation(api.invites.revokePendingInvite);
	const [email, setEmail] = useState("");
	const [feedback, setFeedback] = useState<{
		tone: "error" | "success";
		message: string;
	} | null>(null);
	const [loading, setLoading] = useState(false);
	const [busyInviteId, setBusyInviteId] = useState<Id<"invites"> | null>(null);
	const [copiedInviteId, setCopiedInviteId] = useState<Id<"invites"> | null>(
		null,
	);
	const [duplicateEmail, setDuplicateEmail] = useState<string | null>(null);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setFeedback(null);
		setDuplicateEmail(null);
		setLoading(true);
		try {
			await sendInvite({
				householdId,
				email: email.trim(),
				role: "member",
			});
			trackEvent("invite_sent", { householdId });
			setFeedback({
				tone: "success",
				message: `Invite sent to ${email.trim()}. It now appears in the pending invite list below.`,
			});
			setEmail("");
		} catch (err) {
			const rawMessage =
				err instanceof Error ? err.message : "Failed to send invite.";
			setFeedback({
				tone: "error",
				message: getInviteActionMessage(rawMessage),
			});
			if (isDuplicateInviteError(rawMessage)) {
				setDuplicateEmail(normalizeInviteEmail(email));
			}
			log.error("Send invite failed", { message: rawMessage });
		} finally {
			setLoading(false);
		}
	};

	const handleCopyLink = (invite: PendingInviteView) => {
		const inviteLink = `${window.location.origin}/onboarding?token=${encodeURIComponent(invite.token)}`;
		navigator.clipboard.writeText(inviteLink);
		setCopiedInviteId(invite.inviteId);
		setTimeout(() => setCopiedInviteId(null), 2000);
	};

	const handleResend = async (inviteId: Id<"invites">) => {
		setFeedback(null);
		setBusyInviteId(inviteId);
		try {
			await resendPendingInvite({ householdId, inviteId });
			setFeedback({
				tone: "success",
				message:
					"Invite resent. The existing link stays valid, and the expiry was extended.",
			});
		} catch (err) {
			const rawMessage =
				err instanceof Error ? err.message : "Failed to resend invite.";
			setFeedback({
				tone: "error",
				message: getInviteActionMessage(rawMessage),
			});
			log.error("Resend invite failed", { message: rawMessage });
		} finally {
			setBusyInviteId(null);
		}
	};

	const handleRevoke = async (inviteId: Id<"invites">) => {
		setFeedback(null);
		setBusyInviteId(inviteId);
		try {
			await revokePendingInvite({ householdId, inviteId });
			setFeedback({
				tone: "success",
				message:
					"Invite revoked. You can send a new invite whenever you're ready.",
			});
			setDuplicateEmail(null);
		} catch (err) {
			const rawMessage =
				err instanceof Error ? err.message : "Failed to revoke invite.";
			setFeedback({
				tone: "error",
				message: getInviteActionMessage(rawMessage),
			});
			log.error("Revoke invite failed", { message: rawMessage });
		} finally {
			setBusyInviteId(null);
		}
	};

	return (
		<div className="flex flex-col gap-5">
			<form onSubmit={handleSubmit} className="flex flex-col gap-3">
				<div className="flex flex-col gap-1">
					<Label htmlFor="partner-email">Partner's email</Label>
					<Input
						id="partner-email"
						type="email"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						placeholder="partner@example.com"
						required
					/>
				</div>
				{feedback && (
					<p
						className={
							feedback.tone === "error"
								? "text-destructive text-sm"
								: "text-sm text-muted-foreground"
						}
					>
						{feedback.message}
					</p>
				)}
				<Button type="submit" disabled={loading} className="w-full">
					{loading ? "Sending…" : "Send invite"}
				</Button>
			</form>
			{pendingInvites !== undefined && (
				<PendingInviteList
					invites={pendingInvites}
					duplicateEmail={duplicateEmail}
					busyInviteId={busyInviteId}
					copiedInviteId={copiedInviteId}
					onCopyLink={handleCopyLink}
					onResend={handleResend}
					onRevoke={handleRevoke}
				/>
			)}
		</div>
	);
};
