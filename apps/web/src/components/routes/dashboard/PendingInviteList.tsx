import type { Id } from "@convex/_generated/dataModel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	formatInviteRole,
	formatInviteTimestamp,
	normalizeInviteEmail,
	type PendingInviteView,
} from "../../../lib/invites";

interface PendingInviteListProps {
	invites: PendingInviteView[];
	duplicateEmail: string | null;
	busyInviteId: Id<"invites"> | null;
	copiedInviteId: Id<"invites"> | null;
	onCopyLink: (invite: PendingInviteView) => void;
	onResend: (inviteId: Id<"invites">) => void;
	onRevoke: (inviteId: Id<"invites">) => void;
}

export const PendingInviteList = ({
	invites,
	duplicateEmail,
	busyInviteId,
	copiedInviteId,
	onCopyLink,
	onResend,
	onRevoke,
}: PendingInviteListProps) => {
	if (invites.length === 0) return null;

	return (
		<div className="grid gap-3">
			<div className="space-y-1">
				<h3 className="text-sm font-medium text-foreground">Pending invites</h3>
				<p className="text-sm text-muted-foreground">
					Resend, revoke, or copy the invite link instead of creating
					duplicates.
				</p>
			</div>
			<div className="grid gap-3">
				{invites.map((invite) => {
					const isBusy = busyInviteId === invite.inviteId;
					const isDuplicateMatch =
						duplicateEmail !== null &&
						invite.email !== undefined &&
						normalizeInviteEmail(invite.email) === duplicateEmail;

					return (
						<Card
							key={invite.inviteId}
							className={
								isDuplicateMatch
									? "gap-4 border-amber-300 bg-amber-50/60"
									: "gap-4 border-border/70"
							}
						>
							<CardHeader className="gap-3">
								<div className="flex flex-wrap items-center gap-2">
									<Badge variant="secondary">
										{formatInviteRole(invite.role)}
									</Badge>
									{isDuplicateMatch && (
										<Badge variant="outline">Already pending</Badge>
									)}
								</div>
								<div className="space-y-1">
									<CardTitle className="text-base">
										{invite.email ?? "Manual invite token"}
									</CardTitle>
									<CardDescription>
										Sent {formatInviteTimestamp(invite.createdAt)}. Expires{" "}
										{formatInviteTimestamp(invite.expiresAt)}.
									</CardDescription>
								</div>
							</CardHeader>
							<CardContent className="flex flex-wrap gap-2">
								<Button
									type="button"
									size="sm"
									variant="outline"
									onClick={() => onCopyLink(invite)}
								>
									{copiedInviteId === invite.inviteId
										? "Copied link"
										: "Copy link"}
								</Button>
								{invite.email && (
									<Button
										type="button"
										size="sm"
										variant="outline"
										disabled={isBusy}
										onClick={() => onResend(invite.inviteId)}
									>
										{isBusy ? "Sending…" : "Resend"}
									</Button>
								)}
								<Button
									type="button"
									size="sm"
									variant="ghost"
									disabled={isBusy}
									onClick={() => onRevoke(invite.inviteId)}
								>
									{isBusy ? "Updating…" : "Revoke"}
								</Button>
							</CardContent>
						</Card>
					);
				})}
			</div>
		</div>
	);
};
