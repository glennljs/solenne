import { Bell, Mail, User, Users } from "lucide-react";
import type {
	NotificationPreference,
	SettingsTabOption,
} from "./settingsTypes";

export const SETTINGS_TABS: SettingsTabOption[] = [
	{ id: "account", label: "Account", icon: User },
	{ id: "connected", label: "Connections", icon: Mail },
	{ id: "household", label: "Household", icon: Users },
	{ id: "notifications", label: "Notifications", icon: Bell },
];

export const EMAIL_NOTIFICATION_PREFERENCES: NotificationPreference[] = [
	{
		title: "New candidates extracted",
		desc: "When Solenne finds new items in your emails",
		defaultOn: true,
	},
	{
		title: "Daily digest",
		desc: "A morning summary of upcoming items for the day",
		defaultOn: true,
	},
	{
		title: "Weekly overview",
		desc: "A Sunday evening preview of the week ahead",
		defaultOn: false,
	},
	{
		title: "Household activity",
		desc: "When a member approves, dismisses, or edits an item",
		defaultOn: false,
	},
];

export const PUSH_NOTIFICATION_PREFERENCES: NotificationPreference[] = [
	{
		title: "Upcoming deadlines",
		desc: "Remind me 24 hours before a deadline",
		defaultOn: true,
	},
	{
		title: "Event reminders",
		desc: "Remind me 1 hour before events",
		defaultOn: true,
	},
	{
		title: "Payment due dates",
		desc: "Remind me when payments are coming due",
		defaultOn: true,
	},
];

export const TIMEZONES = Intl.supportedValuesOf("timeZone");
