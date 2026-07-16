import { Ionicons } from "@expo/vector-icons";
import {
	getInviteLookupMessage,
	type InviteLookupInfo,
} from "@solenne/invites";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Text, View } from "react-native";
import { api } from "@/convex/api";
import { Button, Input } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { InvitePreviewCard } from "./InvitePreviewCard";

interface JoinHouseholdFormProps {
	initialInviteHandoffId?: string;
	initialInviteStatus?: "accepted" | "expired" | "missing" | "revoked";
}

const errorTint = mixColor(solenneColors.typeDeadline, 0.08);
const errorBorder = mixColor(solenneColors.typeDeadline, 0.2);

export const JoinHouseholdForm = ({
	initialInviteHandoffId,
	initialInviteStatus,
}: JoinHouseholdFormProps) => {
	const acceptInvite = useMutation(api.invites.acceptInvite);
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

	const handleSubmit = async () => {
		if (isCheckingInvite || !initialInviteHandoffId) {
			setError("Ask a household owner to send you a fresh email invite.");
			return;
		}
		if (inviteInfo?.status !== "pending") {
			setError(getInviteLookupMessage(inviteInfo?.status ?? "missing"));
			return;
		}

		setError(null);
		setLoading(true);
		trackEvent("household_join_submitted");
		try {
			const householdId = await acceptInvite({
				inviteHandoffId: initialInviteHandoffId,
				displayName: displayName.trim() || undefined,
			});
			trackEvent("invite_accepted", { householdId });
			// Navigation handled by OnboardingScreen via query state change
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Failed to accept invite.";
			setError(message);
			trackEvent("household_join_failed", { message });
		} finally {
			setLoading(false);
		}
	};

	if (!hasInviteContext) {
		return (
			<InvitePreviewCard
				title="Join from your invite email"
				description="Ask a household owner to send you a fresh invite email."
			/>
		);
	}

	return (
		<View className="gap-4">
			<View className="gap-2">
				<Text className="text-espresso-75 font-mono-medium text-[11px] uppercase tracking-wider">
					Your name
				</Text>
				<Input
					autoCapitalize="words"
					autoComplete="name"
					onChangeText={setDisplayName}
					placeholder="Jane Smith"
					returnKeyType="done"
					value={displayName}
					onSubmitEditing={() => {
						void handleSubmit();
					}}
				/>
			</View>

			<View
				className="border-t border-dashed pt-4"
				style={{ borderColor: solenneColors.oat }}
			>
				{getInviteCard(inviteInfo, isCheckingInvite)}
			</View>

			{error ? (
				<View
					style={{ backgroundColor: errorTint, borderColor: errorBorder }}
					className="rounded-lg border px-4 py-3"
				>
					<Text
						className="font-body text-[14px] leading-[20px]"
						style={{ color: solenneColors.typeDeadline }}
					>
						{error}
					</Text>
				</View>
			) : null}

			<Button
				disabled={!canSubmit}
				isLoading={loading}
				onPress={() => {
					void handleSubmit();
				}}
				size="lg"
				trailingIcon={
					loading || isCheckingInvite ? undefined : (
						<Ionicons
							name="arrow-forward"
							size={18}
							color={solenneColors.surface}
						/>
					)
				}
			>
				{loading
					? "Joining…"
					: isCheckingInvite
						? "Checking invite…"
						: "Join household"}
			</Button>
		</View>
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
				description="Looking up the household and inviter so you can confirm before you join."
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
