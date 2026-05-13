export type InviteRole = "owner" | "member";
export type InviteLookupStatus =
	| "accepted"
	| "expired"
	| "missing"
	| "pending"
	| "revoked";

export interface InviteLookupInfo {
	status: InviteLookupStatus;
	householdName?: string;
	inviterName?: string;
	role?: InviteRole;
	expiresAt?: number;
}

// TInviteId is parameterized so callers can narrow to Id<"invites"> (web) or string (mobile/neutral).
export interface PendingInviteView<TInviteId = string> {
	inviteId: TInviteId;
	email?: string;
	role: InviteRole;
	householdName: string;
	inviterName?: string;
	createdAt: number;
	expiresAt: number;
}

export function formatInviteRole(role: InviteRole): string {
	return role === "owner" ? "Owner" : "Member";
}

export function formatInviteTimestamp(timestamp: number): string {
	return new Intl.DateTimeFormat(undefined, {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	}).format(timestamp);
}

export function normalizeInviteEmail(email: string): string {
	return email.trim().toLowerCase();
}

export function isDuplicateInviteError(message: string): boolean {
	return message === "An active invite already exists for this email";
}

export function getInviteLookupMessage(status: InviteLookupStatus): string {
	switch (status) {
		case "accepted":
			return "This invite has already been used.";
		case "expired":
			return "This invite has expired. Ask the household owner to send a new one.";
		case "missing":
			return "We couldn't find that invite. Reopen the latest invite email or ask for a new one.";
		case "revoked":
			return "This invite was revoked. Ask the household owner to send a new one.";
		case "pending":
			return "This invite is ready to use.";
	}
}

export function getInviteActionMessage(message: string): string {
	switch (message) {
		case "An active invite already exists for this email":
			return "That address already has a pending invite. Use the pending invite list below to resend or revoke it.";
		case "Invite not found":
			return "That invite is no longer available. Refresh the page and try again.";
		case "This invite cannot be resent by email":
			return "This invite can only be delivered by email. Send a fresh invite instead.";
		case "This invite is no longer pending":
			return "That invite is no longer pending. Refresh the page for the latest state.";
		case "This invite has expired. Send a new invite instead.":
			return "That invite has expired. Send a fresh invite instead.";
		default:
			return message;
	}
}
