import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";

interface InvitePartnerSectionProps {
	householdId: Id<"households">;
}

export const InvitePartnerSection = ({
	householdId,
}: InvitePartnerSectionProps) => {
	const sendInvite = useMutation(api.invites.sendInvite);
	const [email, setEmail] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [sentToken, setSentToken] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setLoading(true);
		try {
			const token = await sendInvite({
				householdId,
				email: email.trim(),
				role: "member",
			});
			trackEvent("invite_sent", { householdId });
			setSentToken(token);
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Failed to send invite.";
			setError(message);
			log.error("Send invite failed", { message });
		} finally {
			setLoading(false);
		}
	};

	const handleCopy = () => {
		if (!sentToken) return;
		navigator.clipboard.writeText(sentToken);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	if (sentToken) {
		return (
			<div className="flex flex-col gap-3">
				<p className="text-sm text-muted-foreground">
					Invite sent to <strong>{email}</strong>. Share this token as a backup
					if the email doesn't arrive:
				</p>
				<div className="flex gap-2">
					<Input value={sentToken} readOnly className="font-mono text-sm" />
					<Button type="button" variant="outline" onClick={handleCopy}>
						{copied ? "Copied" : "Copy"}
					</Button>
				</div>
				<Button
					type="button"
					variant="ghost"
					className="w-fit"
					onClick={() => {
						setSentToken(null);
						setEmail("");
					}}
				>
					Send another invite
				</Button>
			</div>
		);
	}

	return (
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
			{error && <p className="text-destructive text-sm">{error}</p>}
			<Button type="submit" disabled={loading} className="w-full">
				{loading ? "Sending…" : "Send invite"}
			</Button>
		</form>
	);
};
