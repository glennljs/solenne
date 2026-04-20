import type { Id } from "@convex/_generated/dataModel";
import type { ElementType } from "react";

export type SettingsTab =
	| "account"
	| "connected"
	| "household"
	| "notifications";

export type SettingsTabOption = {
	id: SettingsTab;
	label: string;
	icon: ElementType;
};

export type HouseholdMemberWithUser = {
	member: {
		_id: Id<"householdMembers">;
		userId: Id<"users">;
		role: "owner" | "member";
	};
	user?: {
		_id?: Id<"users">;
		name?: string | null;
		email?: string | null;
	} | null;
};

export type PendingInvite = {
	inviteId: Id<"invites">;
	email?: string;
	expiresAt: number;
};

export type NotificationPreference = {
	title: string;
	desc: string;
	defaultOn: boolean;
};
