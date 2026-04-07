import { api } from "@convex/_generated/api";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trackEvent } from "../../../lib/analytics";
import {
	getInviteLookupMessage,
	type InviteLookupInfo,
} from "../../../lib/invites";
import { log } from "../../../lib/logger";
import { InvitePreviewCard } from "./InvitePreviewCard";

interface JoinHouseholdFormProps {
	initialToken?: string;
}

export const JoinHouseholdForm = ({
	initialToken = "",
}: JoinHouseholdFormProps) => {
	const acceptInvite = useMutation(api.invites.acceptInvite);
	const navigate = useNavigate();
	const [displayName, setDisplayName] = useState("");
	const [token, setToken] = useState(initialToken);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const normalizedToken = token.trim();
	const inviteInfo = useQuery(
		api.invites.getInviteInfo,
		normalizedToken ? { token: normalizedToken } : "skip",
	) as InviteLookupInfo | undefined;
	const isCheckingInvite =
		normalizedToken.length > 0 && inviteInfo === undefined;
	const canSubmit =
		normalizedToken.length > 0 &&
		inviteInfo?.status === "pending" &&
		!loading &&
		!isCheckingInvite;

	useEffect(() => {
		setToken(initialToken);
	}, [initialToken]);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (isCheckingInvite) return;
		if (inviteInfo?.status !== "pending") {
			setError(getInviteLookupMessage(inviteInfo?.status ?? "missing"));
			return;
		}

		setError(null);
		setLoading(true);
		try {
			const householdId = await acceptInvite({
				token: normalizedToken,
				displayName: displayName.trim() || undefined,
			});
			trackEvent("invite_accepted", { householdId });
			await navigate({
				to: "/dashboard",
				search: {
					gmail: undefined,
					reason: undefined,
				},
			});
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Failed to accept invite.";
			setError(message);
			log.error("Accept invite failed", { message });
		} finally {
			setLoading(false);
		}
	};

	const inviteCard = getInviteCard(
		inviteInfo,
		normalizedToken,
		isCheckingInvite,
	);

	return (
		<form onSubmit={handleSubmit} className="flex flex-col gap-4">
			<div className="flex flex-col gap-1">
				<Label htmlFor="join-display-name">Your name</Label>
				<Input
					id="join-display-name"
					type="text"
					value={displayName}
					onChange={(event) => setDisplayName(event.target.value)}
					placeholder="Jane Smith"
					required
				/>
			</div>
			<div className="flex flex-col gap-1">
				<Label htmlFor="invite-token">Invite token</Label>
				<Input
					id="invite-token"
					type="text"
					value={token}
					onChange={(event) => setToken(event.target.value)}
					placeholder="Paste your invite token"
					required
				/>
			</div>
			{inviteCard}
			{error && <p className="text-destructive text-sm">{error}</p>}
			<Button type="submit" disabled={!canSubmit} className="w-full">
				{loading
					? "Joining…"
					: isCheckingInvite
						? "Checking invite…"
						: "Join household"}
			</Button>
		</form>
	);
};

function getInviteCard(
	inviteInfo: InviteLookupInfo | undefined,
	token: string,
	isCheckingInvite: boolean,
) {
	if (!token) return null;
	if (isCheckingInvite) {
		return (
			<InvitePreviewCard
				title="Checking invite"
				description="Looking up the household and inviter so you can confirm the invite before you join."
			/>
		);
	}
	if (!inviteInfo) return null;
	if (inviteInfo.status !== "pending") {
		return (
			<InvitePreviewCard
				title="This invite needs attention"
				description={getInviteLookupMessage(inviteInfo.status)}
				role={inviteInfo.role}
				householdName={inviteInfo.householdName}
				inviterName={inviteInfo.inviterName}
				tone="destructive"
			/>
		);
	}

	return (
		<InvitePreviewCard
			title={`Join ${inviteInfo.householdName ?? "this household"}`}
			description={`You'll join as a ${inviteInfo.role ?? "member"} before you land in the shared dashboard.`}
			role={inviteInfo.role}
			householdName={inviteInfo.householdName}
			inviterName={inviteInfo.inviterName}
			expiresAt={inviteInfo.expiresAt}
		/>
	);
}
