import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@solenne/ui";
import { formatInviteTimestamp } from "../../../lib/invites";
import {
	settingsSmallButtonClass,
	settingsTextActionClass,
} from "./settingsStyles";
import type { PendingInvite } from "./settingsTypes";

type PendingInviteCardProps = {
	invite: PendingInvite;
	isBusy: boolean;
	isDuplicateMatch: boolean;
	onResend: (inviteId: Id<"invites">) => void | Promise<void>;
	onRevoke: (inviteId: Id<"invites">) => void | Promise<void>;
};

export const PendingInviteCard = ({
	invite,
	isBusy,
	isDuplicateMatch,
	onResend,
	onRevoke,
}: PendingInviteCardProps) => (
	<div
		className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-3 ${
			isDuplicateMatch
				? "border-type-payment/30 bg-type-payment/10"
				: "border-oat bg-oat-light/30"
		}`}
	>
		<div>
			<p className="m-0 text-sm font-medium text-espresso">
				{invite.email ?? "Invite"}
			</p>
			<p className="m-0 text-xs text-espresso-50">
				Expires {formatInviteTimestamp(invite.expiresAt)}
			</p>
		</div>
		<div className="flex items-center gap-2">
			{invite.email ? (
				<Button
					disabled={isBusy}
					onClick={() => void onResend(invite.inviteId)}
					className={settingsTextActionClass}
					size="sm"
					variant="ghost"
				>
					{isBusy ? "Sending" : "Resend"}
				</Button>
			) : null}
			<Button
				disabled={isBusy}
				onClick={() => void onRevoke(invite.inviteId)}
				className={settingsSmallButtonClass}
				size="sm"
				variant="dangerGhost"
			>
				{isBusy ? "Canceling" : "Cancel"}
			</Button>
		</div>
	</div>
);
