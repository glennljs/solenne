import { Mail, User, Users } from "lucide-react";
import type { SettingsTabOption } from "./settingsTypes";

export const SETTINGS_TABS: SettingsTabOption[] = [
	{ id: "account", label: "Account", icon: User },
	{ id: "connected", label: "Connections", icon: Mail },
	{ id: "household", label: "Household", icon: Users },
];

export const TIMEZONES = [
	"UTC",
	...Intl.supportedValuesOf("timeZone").filter((value) => value !== "UTC"),
];
