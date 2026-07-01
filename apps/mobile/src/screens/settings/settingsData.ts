export {
	DEFAULT_REMINDER_HOUR,
	formatReminderHourLabel,
	REMINDER_HOUR_OPTIONS,
} from "@solenne/constants";
export { formatTimezoneLabel, TIMEZONES } from "@solenne/timezones";

export type DateFormatPreference = "month_day" | "day_month";

export const DATE_FORMAT_OPTIONS: Array<{
	value: DateFormatPreference;
	label: string;
	description: string;
}> = [
	{
		value: "day_month",
		label: "DD/MM/YYYY",
		description: "04/05/2026 means 4 May",
	},
	{
		value: "month_day",
		label: "MM/DD/YYYY",
		description: "04/05/2026 means April 5",
	},
];

export const getDateFormatLabel = (
	value: DateFormatPreference | undefined,
): string =>
	DATE_FORMAT_OPTIONS.find((option) => option.value === value)?.label ??
	"DD/MM/YYYY";

export const getDetectedDateFormatPreference = (): DateFormatPreference => {
	const locale = Intl.DateTimeFormat().resolvedOptions().locale ?? "";
	return locale.toLowerCase().includes("-us") ? "month_day" : "day_month";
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
