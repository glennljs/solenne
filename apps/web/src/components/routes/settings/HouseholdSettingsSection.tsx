import { api } from "@convex/_generated/api";
import { useState } from "react";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import { HouseholdDateFormatSection } from "./HouseholdDateFormatSection";
import { HouseholdMembersSection } from "./HouseholdMembersSection";
import { HouseholdNameSection } from "./HouseholdNameSection";
import { HouseholdTimezoneSection } from "./HouseholdTimezoneSection";
import { KidsSettingsSection } from "./KidsSettingsSection";
import { PendingInvitationsSection } from "./PendingInvitationsSection";
import { SettingsList } from "./SettingsList";
import { SettingsSection } from "./SettingsSection";

export const HouseholdSettingsSection = () => {
	const [inviteComposerOpen, setInviteComposerOpen] = useState(false);
	const household = useQuery(api.households.getCurrentHousehold);
	const currentUser = useQuery(api.users.getCurrentUser);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const currentMembership =
		currentUser && members
			? members.find(
					(membership) => membership.member.userId === currentUser._id,
				)
			: undefined;
	const isOwner = currentMembership?.member.role === "owner";

	if (!household || !members || !currentUser) return null;

	return (
		<div className="space-y-6">
			<HouseholdMembersSection
				householdId={household._id}
				members={members}
				isOwner={isOwner}
				onInviteToggle={() => setInviteComposerOpen((current) => !current)}
			/>
			{isOwner ? (
				<PendingInvitationsSection
					householdId={household._id}
					open={inviteComposerOpen}
					onOpenChange={setInviteComposerOpen}
				/>
			) : null}
			<KidsSettingsSection householdId={household._id} />
			<SettingsSection
				title="Household details"
				description="Shared across all members. Used when Solenne reads dates from forwarded mail."
			>
				<SettingsList>
					<HouseholdNameSection
						householdId={household._id}
						householdName={household.name}
						isOwner={isOwner}
					/>
					<HouseholdTimezoneSection
						householdId={household._id}
						timezone={household.timezone}
						isOwner={isOwner}
					/>
					<HouseholdDateFormatSection
						householdId={household._id}
						dateFormatPreference={
							household.dateFormatPreference === "month_day"
								? "month_day"
								: "day_month"
						}
						isOwner={isOwner}
					/>
				</SettingsList>
			</SettingsSection>
		</div>
	);
};
