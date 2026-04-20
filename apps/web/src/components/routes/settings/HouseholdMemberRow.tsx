import type { Id } from "@convex/_generated/dataModel";
import { IconButton } from "@solenne/ui";
import { Trash2 } from "lucide-react";
import type { HouseholdMemberWithUser } from "./settingsTypes";
import { getInitials } from "./settingsUtils";

type HouseholdMemberRowProps = {
	member: HouseholdMemberWithUser["member"];
	user: HouseholdMemberWithUser["user"];
	isOwner: boolean;
	onRemoveMember: (targetUserId: Id<"users">) => void | Promise<void>;
};

export const HouseholdMemberRow = ({
	member,
	user,
	isOwner,
	onRemoveMember,
}: HouseholdMemberRowProps) => (
	<div className="flex items-center gap-3 px-5 py-4">
		<div className="flex h-9 w-9 items-center justify-center rounded-full bg-sage text-xs font-semibold text-white">
			{getInitials(user?.name ?? user?.email)}
		</div>
		<div className="min-w-0 flex-1">
			<p className="m-0 text-sm font-medium text-espresso">
				{user?.name ?? user?.email ?? "Unknown"}
			</p>
			<p className="m-0 text-xs text-espresso-50">
				{member.role === "owner" ? "Admin" : "Member"}
			</p>
		</div>
		{member.role === "owner" ? (
			<span className="rounded-full bg-sage-light px-2 py-0.5 text-xs font-medium text-sage">
				Admin
			</span>
		) : isOwner ? (
			<IconButton
				onClick={() => void onRemoveMember(member.userId)}
				className="h-8 w-8"
				size="sm"
				variant="dangerGhost"
			>
				<Trash2 className="h-4 w-4" />
			</IconButton>
		) : null}
	</div>
);
