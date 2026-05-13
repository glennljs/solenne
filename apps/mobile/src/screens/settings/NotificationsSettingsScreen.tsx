import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";

import { SettingsGroup } from "./SettingsGroup";
import { SettingsSubScreen } from "./SettingsSubScreen";
import { SettingsToggleRow } from "./SettingsToggleRow";

export const NotificationsSettingsScreen = () => {
	const prefs = useQuery(api.notifications.getCurrentPreferences);
	const updatePrefs = useMutation(api.notifications.updateCurrentPreferences);
	const [savingKey, setSavingKey] = useState<string | null>(null);

	useEffect(() => {
		trackEvent("settings_viewed", { tab: "notifications" });
	}, []);

	const update = async (
		key:
			| "emailEnabled"
			| "dueSoonEnabled"
			| "digestEnabled"
			| "assignmentAlertEnabled"
			| "ingestionReceiptEnabled",
		value: boolean,
	) => {
		setSavingKey(key);
		try {
			await updatePrefs({ [key]: value });
		} catch (error) {
			console.warn("Notification preference update failed", {
				key,
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setSavingKey(null);
		}
	};

	if (prefs === undefined) {
		return (
			<SettingsSubScreen>
				<SettingsGroup title="Email">
					<SettingsToggleRow
						label="Email notifications"
						description="Loading preferences"
						value={false}
						onChange={() => undefined}
						disabled
					/>
				</SettingsGroup>
			</SettingsSubScreen>
		);
	}

	const emailEnabled = prefs?.emailEnabled ?? false;

	return (
		<SettingsSubScreen>
			<SettingsGroup
				title="Email"
				footer="Choose which household updates Solenne sends by email."
			>
				<SettingsToggleRow
					label="Email notifications"
					description="Master switch for all email updates"
					value={emailEnabled}
					onChange={(next) => {
						void update("emailEnabled", next);
					}}
					disabled={savingKey === "emailEnabled"}
				/>
			</SettingsGroup>

			<SettingsGroup title="What to send">
				<SettingsToggleRow
					label="Processing receipts"
					description="A short confirmation after Solenne processes forwarded email."
					value={prefs?.ingestionReceiptEnabled ?? true}
					onChange={(next) => {
						void update("ingestionReceiptEnabled", next);
					}}
					disabled={!emailEnabled || savingKey === "ingestionReceiptEnabled"}
				/>
				<SettingsToggleRow
					label="Due reminders"
					description="A morning email when items are due soon or overdue."
					value={prefs?.dueSoonEnabled ?? false}
					onChange={(next) => {
						void update("dueSoonEnabled", next);
					}}
					disabled={!emailEnabled || savingKey === "dueSoonEnabled"}
				/>
				<SettingsToggleRow
					label="Assignment alerts"
					description="An email when someone assigns an item to you."
					value={prefs?.assignmentAlertEnabled ?? false}
					onChange={(next) => {
						void update("assignmentAlertEnabled", next);
					}}
					disabled={!emailEnabled || savingKey === "assignmentAlertEnabled"}
				/>
				<SettingsToggleRow
					label="Weekly digest"
					description="A weekly recap of what's due, waiting, new, and done."
					value={prefs?.digestEnabled ?? false}
					onChange={(next) => {
						void update("digestEnabled", next);
					}}
					disabled={!emailEnabled || savingKey === "digestEnabled"}
				/>
			</SettingsGroup>

			<SettingsGroup title="Push">
				<SettingsToggleRow
					label="Push notifications"
					description="Coming soon — get pinged on your phone."
					value={prefs && "pushEnabled" in prefs ? prefs.pushEnabled : false}
					onChange={() => undefined}
					disabled
				/>
			</SettingsGroup>
		</SettingsSubScreen>
	);
};
