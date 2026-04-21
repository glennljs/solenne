import { Badge } from "@solenne/ui";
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
	const isDestructive = tone === "destructive";

	return (
		<section
			className={
				isDestructive
					? "rounded-[var(--ui-radius-lg)] border border-[color-mix(in_srgb,var(--ui-color-type-deadline)_22%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_6%,white)] px-5 py-5"
					: undefined
			}
		>
			<div className="grid gap-4">
				<div className="flex items-center gap-2">
					<Badge tone={badgeTone}>
						{isDestructive ? "Invite issue" : "Invite preview"}
					</Badge>
					{role ? <Badge>{formatInviteRole(role)}</Badge> : null}
				</div>
				<div className="space-y-2">
					<h3 className="font-[var(--ui-font-display)] text-[1.6rem] leading-[1.1] tracking-[-0.01em] text-[var(--ui-color-espresso)]">
						{title}
					</h3>
					<p className="text-sm leading-6 text-[var(--ui-color-espresso-50)]">
						{description}
					</p>
				</div>
			</div>
			{(householdName || inviterName || expiresAt) && (
				<dl className="mt-5 grid gap-2 text-sm">
					{householdName && (
						<div className="flex items-center justify-between gap-3">
							<dt className="text-[var(--ui-color-espresso-50)]">Household</dt>
							<dd className="font-medium text-[var(--ui-color-espresso)]">
								{householdName}
							</dd>
						</div>
					)}
					{inviterName && (
						<div className="flex items-center justify-between gap-3">
							<dt className="text-[var(--ui-color-espresso-50)]">Invited by</dt>
							<dd className="font-medium text-[var(--ui-color-espresso)]">
								{inviterName}
							</dd>
						</div>
					)}
					{expiresAt && !isDestructive && (
						<div className="flex items-center justify-between gap-3">
							<dt className="text-[var(--ui-color-espresso-50)]">Expires</dt>
							<dd className="font-medium text-[var(--ui-color-espresso)]">
								{formatInviteTimestamp(expiresAt)}
							</dd>
						</div>
					)}
				</dl>
			)}
		</section>
	);
};
