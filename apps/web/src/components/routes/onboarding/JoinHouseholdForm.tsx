import { api } from "@convex/_generated/api";
import { Button, Input, Label } from "@solenne/ui";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { type FormEvent, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import {
	getInviteLookupMessage,
	type InviteLookupInfo,
} from "../../../lib/invites";
import { log } from "../../../lib/logger";
import { InvitePreviewCard } from "./InvitePreviewCard";

interface JoinHouseholdFormProps {
	initialInviteHandoffId?: string;
	initialInviteStatus?: "accepted" | "expired" | "missing" | "revoked";
}

export const JoinHouseholdForm = ({
	initialInviteHandoffId,
	initialInviteStatus,
}: JoinHouseholdFormProps) => {
	const acceptInvite = useMutation(api.invites.acceptInvite);
	const navigate = useNavigate();
	const [displayName, setDisplayName] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const resolvedInviteInfo = useQuery(
		api.invites.getInviteInfoFromHandoff,
		initialInviteHandoffId
			? { inviteHandoffId: initialInviteHandoffId }
			: "skip",
	) as InviteLookupInfo | undefined;
	const inviteInfo =
		resolvedInviteInfo ??
		(initialInviteStatus
			? ({ status: initialInviteStatus } as InviteLookupInfo)
			: undefined);
	const isCheckingInvite = Boolean(
		initialInviteHandoffId && resolvedInviteInfo === undefined,
	);
	const hasInviteContext = Boolean(
		initialInviteHandoffId || initialInviteStatus,
	);
	const canSubmit =
		Boolean(initialInviteHandoffId) &&
		inviteInfo?.status === "pending" &&
		!loading &&
		!isCheckingInvite;

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (isCheckingInvite) return;
		if (!initialInviteHandoffId) {
			setError("Ask a household owner to send you a fresh email invite.");
			return;
		}
		if (inviteInfo?.status !== "pending") {
			setError(getInviteLookupMessage(inviteInfo?.status ?? "missing"));
			return;
		}

		setError(null);
		setLoading(true);
		try {
			const householdId = await acceptInvite({
				inviteHandoffId: initialInviteHandoffId,
				displayName: displayName.trim() || undefined,
			});
			trackEvent("invite_accepted", { householdId });
			await navigate({ to: "/inbox" });
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Failed to accept invite.";
			setError(message);
			log.error("Accept invite failed", { message });
		} finally {
			setLoading(false);
		}
	};

	if (!hasInviteContext) {
		return (
			<InvitePreviewCard
				title="Join from your invite email"
				description="Ask a household owner to send you a fresh invite email. Manual token entry is no longer supported."
			/>
		);
	}

	const inviteCard = getInviteCard(inviteInfo, isCheckingInvite);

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
			<div className="border-t border-dashed border-[var(--ui-color-oat)] pt-5">
				{inviteCard}
			</div>
			{error ? (
				<p className="rounded-[1rem] border border-[color-mix(in_srgb,var(--ui-color-type-deadline)_20%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_8%,white)] px-4 py-3 text-sm text-[var(--ui-color-type-deadline)]">
					{error}
				</p>
			) : null}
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
	isCheckingInvite: boolean,
) {
	if (isCheckingInvite) {
		return (
			<InvitePreviewCard
				title="Checking invite"
				description="Looking up the household and inviter so you can confirm the invite before you join."
			/>
		);
	}
	if (!inviteInfo) {
		return (
			<InvitePreviewCard
				title="This invite needs attention"
				description="This invite link is no longer active. Reopen the latest invite email and try again."
				tone="destructive"
			/>
		);
	}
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
			description={`You'll join as a ${inviteInfo.role ?? "member"} before you land in the shared inbox.`}
			role={inviteInfo.role}
			householdName={inviteInfo.householdName}
			inviterName={inviteInfo.inviterName}
			expiresAt={inviteInfo.expiresAt}
		/>
	);
}
