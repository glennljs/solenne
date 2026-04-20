import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@solenne/ui";
import { useMutation } from "convex/react";
import { Plus } from "lucide-react";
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

export const HouseholdMembersSection = ({
	householdId,
	members,
	isOwner,
	onInviteToggle,
}: HouseholdMembersSectionProps) => {
	const removeMember = useMutation(api.household_members.removeMember);

	const handleRemoveMember = async (targetUserId: Id<"users">) => {
		try {
			await removeMember({ householdId, targetUserId });
			trackEvent("member_removed", { householdId });
		} catch (err) {
			log.error("Remove member failed", {
				error: err instanceof Error ? err.message : String(err),
			});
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
						onRemoveMember={handleRemoveMember}
					/>
				))}
			</SettingsList>
		</SettingsSection>
	);
};
