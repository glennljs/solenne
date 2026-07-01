import { Bell, CreditCard, HelpCircle, Mail, User, Users } from "lucide-react";

export {
	DEFAULT_REMINDER_HOUR,
	formatReminderHourLabel,
	REMINDER_HOUR_OPTIONS,
} from "@solenne/constants";
export { formatTimezoneLabel, TIMEZONES } from "@solenne/timezones";

import type { SettingsTabOption } from "./settingsTypes";

export const SETTINGS_TABS: SettingsTabOption[] = [
	{ id: "account", label: "Account", icon: User },
	{ id: "billing", label: "Billing", icon: CreditCard },
	{ id: "notifications", label: "Notifications", icon: Bell },
	{ id: "connected", label: "Connections", icon: Mail },
	{ id: "household", label: "Household", icon: Users },
	{ id: "help", label: "Help", icon: HelpCircle },
];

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
	const locale =
		navigator.languages?.[0] ??
		Intl.DateTimeFormat().resolvedOptions().locale ??
		"";
	return locale.toLowerCase().includes("-us") ? "month_day" : "day_month";
};
