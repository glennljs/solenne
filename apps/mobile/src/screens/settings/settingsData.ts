const supportedValuesOf = (
	Intl as typeof Intl & {
		supportedValuesOf?: (key: "timeZone") => string[];
	}
).supportedValuesOf;

export const TIMEZONES = [
	"UTC",
	...(supportedValuesOf?.("timeZone").filter((value) => value !== "UTC") ?? [
		"America/Los_Angeles",
		"America/Denver",
		"America/Chicago",
		"America/New_York",
		"Europe/London",
		"Europe/Paris",
		"Asia/Singapore",
		"Asia/Tokyo",
		"Australia/Sydney",
	]),
];

export const formatTimezoneLabel = (timezone: string): string => {
	const city = timezone.split("/").pop()?.replace(/_/g, " ") ?? timezone;
	try {
		const parts = new Intl.DateTimeFormat("en-US", {
			timeZone: timezone,
			timeZoneName: "shortOffset",
		}).formatToParts(new Date());
		const offset = parts.find((part) => part.type === "timeZoneName")?.value;
		return offset ? `${city} (${offset})` : city;
	} catch {
		return city;
	}
};

export const normalizeInviteEmail = (email: string): string =>
	email.trim().toLowerCase();

export const isDuplicateInviteError = (message: string): boolean =>
	message === "An active invite already exists for this email";

export const getInviteActionMessage = (message: string): string => {
	switch (message) {
		case "An active invite already exists for this email":
			return "That address already has a pending invite. Use the pending invite list below to resend or revoke it.";
		case "Invite not found":
			return "That invite is no longer available. Refresh and try again.";
		case "This invite cannot be resent by email":
			return "This invite can only be delivered by email. Send a fresh invite instead.";
		case "This invite is no longer pending":
			return "That invite is no longer pending. Refresh for the latest state.";
		case "This invite has expired. Send a new invite instead.":
			return "That invite has expired. Send a fresh invite instead.";
		default:
			return message;
	}
};
