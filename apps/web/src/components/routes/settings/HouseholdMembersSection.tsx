import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	Button,
} from "@solenne/ui";
import { useMutation } from "convex/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";
import { HouseholdMemberRow } from "./HouseholdMemberRow";
import { SettingsList } from "./SettingsList";
import { SettingsSection } from "./SettingsSection";
import { settingsSmallButtonClass } from "./settingsStyles";
import type { HouseholdMemberWithUser } from "./settingsTypes";

type HouseholdMembersSectionProps = {
	householdId: Id<"households">;
	members: HouseholdMemberWithUser[];
	isOwner: boolean;
	onInviteToggle: () => void;
};

type PendingRemoval = {
	userId: Id<"users">;
	displayName: string;
};

export const HouseholdMembersSection = ({
	householdId,
	members,
	isOwner,
	onInviteToggle,
}: HouseholdMembersSectionProps) => {
	const removeMember = useMutation(api.household_members.removeMember);
	const [pendingRemoval, setPendingRemoval] = useState<PendingRemoval | null>(
		null,
	);
	const [removing, setRemoving] = useState(false);

	const handleRequestRemove = (targetUserId: Id<"users">) => {
		const match = members.find(({ member }) => member.userId === targetUserId);
		const displayName =
			match?.user?.name ?? match?.user?.email ?? "this member";
		setPendingRemoval({ userId: targetUserId, displayName });
	};

	const handleConfirmRemove = async () => {
		if (!pendingRemoval) return;
		setRemoving(true);
		try {
			await removeMember({
				householdId,
				targetUserId: pendingRemoval.userId,
			});
			trackEvent("member_removed", { householdId });
			setPendingRemoval(null);
		} catch (err) {
			log.error("Remove member failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setRemoving(false);
		}
	};

	return (
		<SettingsSection
			title="Members"
			description={`${members.length} people in your household`}
			action={
				isOwner ? (
					<Button
						onClick={onInviteToggle}
						className={settingsSmallButtonClass}
						size="sm"
					>
						<Plus className="h-3 w-3" />
						Invite member
					</Button>
				) : null
			}
		>
			<SettingsList>
				{members.map(({ member, user }) => (
					<HouseholdMemberRow
						key={member._id}
						member={member}
						user={user}
						isOwner={isOwner}
						onRemoveMember={handleRequestRemove}
					/>
				))}
			</SettingsList>
			<AlertDialog
				open={pendingRemoval !== null}
				onOpenChange={(open) => {
					if (!open && !removing) setPendingRemoval(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Remove member?</AlertDialogTitle>
						<AlertDialogDescription>
							{pendingRemoval
								? `${pendingRemoval.displayName} will lose access to this household. You can invite them again later.`
								: null}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
						<AlertDialogAction
							variant="danger"
							disabled={removing}
							onClick={(event) => {
								event.preventDefault();
								void handleConfirmRemove();
							}}
						>
							{removing ? "Removing" : "Remove"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</SettingsSection>
	);
};
