import { Badge, Card } from "@solenne/ui";
import {
	formatInviteRole,
	formatInviteTimestamp,
	type InviteRole,
} from "../../../lib/invites";

interface InvitePreviewCardProps {
	title: string;
	description: string;
	role?: InviteRole;
	householdName?: string;
	inviterName?: string;
	expiresAt?: number;
	tone?: "default" | "destructive";
}

export const InvitePreviewCard = ({
	title,
	description,
	role,
	householdName,
	inviterName,
	expiresAt,
	tone = "default",
}: InvitePreviewCardProps) => {
	const badgeTone = tone === "destructive" ? "danger" : "success";

	return (
		<Card
			padding="lg"
			className={
				tone === "destructive"
					? "border-[color-mix(in_srgb,var(--ui-color-type-deadline)_22%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_6%,white)]"
					: "bg-[var(--ui-color-oat-light)]"
			}
		>
			<div className="grid gap-3">
				<div className="flex items-center gap-2">
					<Badge tone={badgeTone}>
						{tone === "destructive" ? "Invite issue" : "Invite preview"}
					</Badge>
					{role ? <Badge>{formatInviteRole(role)}</Badge> : null}
				</div>
				<div className="space-y-1">
					<h3 className="font-[var(--ui-font-display)] text-2xl leading-tight text-[var(--ui-color-espresso)]">
						{title}
					</h3>
					<p className="text-sm leading-6 text-[var(--ui-color-espresso-50)]">
						{description}
					</p>
				</div>
			</div>
			{(householdName || inviterName || expiresAt) && (
				<div className="mt-5 grid gap-2 text-sm">
					{householdName && (
						<div className="flex items-center justify-between gap-3">
							<span className="text-[var(--ui-color-espresso-50)]">
								Household
							</span>
							<span className="font-medium text-[var(--ui-color-espresso)]">
								{householdName}
							</span>
						</div>
					)}
					{inviterName && (
						<div className="flex items-center justify-between gap-3">
							<span className="text-[var(--ui-color-espresso-50)]">
								Invited by
							</span>
							<span className="font-medium text-[var(--ui-color-espresso)]">
								{inviterName}
							</span>
						</div>
					)}
					{expiresAt && tone !== "destructive" && (
						<div className="flex items-center justify-between gap-3">
							<span className="text-[var(--ui-color-espresso-50)]">
								Expires
							</span>
							<span className="font-medium text-[var(--ui-color-espresso)]">
								{formatInviteTimestamp(expiresAt)}
							</span>
						</div>
					)}
				</div>
			)}
		</Card>
	);
};
