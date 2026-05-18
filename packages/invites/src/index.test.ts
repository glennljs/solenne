import { describe, expect, test } from "vitest";
import {
	formatInviteRole,
	formatInviteTimestamp,
	getInviteActionMessage,
	getInviteLookupMessage,
	isDuplicateInviteError,
	normalizeInviteEmail,
} from "./index";

describe("@solenne/invites", () => {
	test("keeps invite display labels stable across clients", () => {
		expect(formatInviteRole("owner")).toBe("Owner");
		expect(formatInviteRole("member")).toBe("Member");
	});

	test("normalizes invite emails without provider-specific rewriting", () => {
		expect(normalizeInviteEmail("  First.Last+Parent@Gmail.COM  ")).toBe(
			"first.last+parent@gmail.com",
		);
	});

	test("formats pending invite timestamps for compact resend lists", () => {
		const timestamp = new Date(2026, 4, 19, 16, 5).getTime();
		const formatted = formatInviteTimestamp(timestamp);

		expect(formatted).toMatch(/May 19|19 May/);
		expect(formatted).toMatch(/4:05\s?PM|16:05/);
	});

	test("maps invite lookup statuses to user-facing recovery messages", () => {
		expect(getInviteLookupMessage("pending")).toBe(
			"This invite is ready to use.",
		);
		expect(getInviteLookupMessage("accepted")).toBe(
			"This invite has already been used.",
		);
		expect(getInviteLookupMessage("expired")).toBe(
			"This invite has expired. Ask the household owner to send a new one.",
		);
		expect(getInviteLookupMessage("missing")).toBe(
			"We couldn't find that invite. Reopen the latest invite email or ask for a new one.",
		);
		expect(getInviteLookupMessage("revoked")).toBe(
			"This invite was revoked. Ask the household owner to send a new one.",
		);
	});

	test("maps backend invite action errors to settings copy", () => {
		expect(
			isDuplicateInviteError("An active invite already exists for this email"),
		).toBe(true);
		expect(isDuplicateInviteError("Invite not found")).toBe(false);
		expect(getInviteActionMessage("An active invite already exists for this email"))
			.toBe(
				"That address already has a pending invite. Use the pending invite list below to resend or revoke it.",
			);
		expect(getInviteActionMessage("Invite not found")).toBe(
			"That invite is no longer available. Refresh the page and try again.",
		);
		expect(getInviteActionMessage("This invite cannot be resent by email")).toBe(
			"This invite can only be delivered by email. Send a fresh invite instead.",
		);
		expect(getInviteActionMessage("This invite is no longer pending")).toBe(
			"That invite is no longer pending. Refresh the page for the latest state.",
		);
		expect(
			getInviteActionMessage("This invite has expired. Send a new invite instead."),
		).toBe("That invite has expired. Send a fresh invite instead.");
		expect(getInviteActionMessage("Unexpected provider failure")).toBe(
			"Unexpected provider failure",
		);
	});
});
