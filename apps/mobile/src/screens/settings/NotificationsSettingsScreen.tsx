import { useState } from "react";

import { demoNotificationPrefs } from "@/demo/demoData";

import {
	SettingsGroup,
	SettingsSubScreen,
	SettingsToggleRow
} from "./components";

export const NotificationsSettingsScreen = () => {
	const [prefs, setPrefs] = useState(demoNotificationPrefs);

	const set = <K extends keyof typeof prefs>(key: K, value: boolean) =>
		setPrefs((current) => ({ ...current, [key]: value }));

	const childrenDisabled = !prefs.emailEnabled;

	return (
		<SettingsSubScreen title="Notifications">
			<SettingsGroup
				title="Email"
				footer="Choose which household updates Solenne sends by email."
			>
				<SettingsToggleRow
					label="Email notifications"
					description="Master switch for all email updates"
					value={prefs.emailEnabled}
					onChange={(next) => set("emailEnabled", next)}
				/>
			</SettingsGroup>

			<SettingsGroup title="What to send">
				<SettingsToggleRow
					label="Processing receipts"
					description="A short confirmation after Solenne processes forwarded email."
					value={prefs.ingestionReceiptEnabled}
					onChange={(next) => set("ingestionReceiptEnabled", next)}
					disabled={childrenDisabled}
				/>
				<SettingsToggleRow
					label="Due reminders"
					description="A morning email when items are due soon or overdue."
					value={prefs.dueSoonEnabled}
					onChange={(next) => set("dueSoonEnabled", next)}
					disabled={childrenDisabled}
				/>
				<SettingsToggleRow
					label="Assignment alerts"
					description="An email when someone assigns an item to you."
					value={prefs.assignmentAlertEnabled}
					onChange={(next) => set("assignmentAlertEnabled", next)}
					disabled={childrenDisabled}
				/>
				<SettingsToggleRow
					label="Weekly digest"
					description="A weekly recap of what's due, waiting, new, and done."
					value={prefs.digestEnabled}
					onChange={(next) => set("digestEnabled", next)}
					disabled={childrenDisabled}
				/>
			</SettingsGroup>

			<SettingsGroup title="Push">
				<SettingsToggleRow
					label="Push notifications"
					description="Coming soon — get pinged on your phone."
					value={prefs.pushEnabled}
					onChange={(next) => set("pushEnabled", next)}
					disabled
				/>
			</SettingsGroup>
		</SettingsSubScreen>
	);
};
