import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";

import { api } from "@/convex/api";
import { Button } from "@/design/primitives";
import { trackEvent } from "@/lib/analytics";
import { registerPushNotifications } from "@/notifications/registerPushNotifications";

import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";
import { SettingsSubScreen } from "./SettingsSubScreen";
import { SettingsToggleRow } from "./SettingsToggleRow";

const getPushUnavailableMessage = (reason: string) => {
	if (reason === "missing_ios_push_entitlement") {
		return "Push needs a new iOS build before it can be enabled.";
	}
	if (reason === "missing_project_id") {
		return "Push notifications are missing the EAS project ID.";
	}
	return "Push notifications are unavailable on this device.";
};

export const NotificationsSettingsScreen = () => {
	const prefs = useQuery(api.notifications.getCurrentPreferences);
	const updatePrefs = useMutation(api.notifications.updateCurrentPreferences);
	const registerPushDevice = useMutation(api.notifications.registerPushDevice);
	const disablePushDevice = useMutation(api.notifications.disablePushDevice);
	const sendTestPush = useMutation(api.notifications.sendTestPushNotification);
	const markPushPrompted = useMutation(
		api.notifications.markPushPermissionPrompted,
	);
	const [savingKey, setSavingKey] = useState<string | null>(null);
	const [pushStatus, setPushStatus] = useState<string | null>(null);
	const [isSendingTestPush, setIsSendingTestPush] = useState(false);

	useEffect(() => {
		trackEvent("settings_viewed", { tab: "notifications" });
	}, []);

	const update = async (
		key:
			| "emailEnabled"
			| "dueSoonEnabled"
			| "digestEnabled"
			| "assignmentAlertEnabled"
			| "ingestionReceiptEnabled"
			| "pushEnabled",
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

	const updatePush = async (value: boolean) => {
		setSavingKey("pushEnabled");
		setPushStatus(null);
		try {
			if (!value) {
				await updatePrefs({ pushEnabled: false });
				await disablePushDevice({});
				return;
			}
			const result = await registerPushNotifications(registerPushDevice);
			await markPushPrompted({});
			if (result.status !== "registered") {
				setPushStatus(
					result.status === "denied"
						? "Permission was not granted."
						: getPushUnavailableMessage(result.reason),
				);
				await updatePrefs({ pushEnabled: false });
				return;
			}
			await updatePrefs({ pushEnabled: true });
		} catch (error) {
			setPushStatus("Push notification setup failed.");
			console.warn("Push notification preference update failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setSavingKey(null);
		}
	};

	const sendTest = async () => {
		setIsSendingTestPush(true);
		setPushStatus(null);
		try {
			await sendTestPush({});
			setPushStatus("Test notification sent.");
		} catch (error) {
			setPushStatus(
				error instanceof Error
					? error.message.replace(/^\[CONVEX [^\]]+\]\s*/u, "")
					: "Test notification failed.",
			);
			console.warn("Test push notification failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setIsSendingTestPush(false);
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
	const pushEnabled =
		prefs && "pushEnabled" in prefs ? prefs.pushEnabled : false;
	const notificationTypesDisabled = !emailEnabled && !pushEnabled;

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

			<SettingsGroup title="Push">
				<SettingsToggleRow
					label="Push notifications"
					description={
						pushStatus ?? "Get signed-in household updates on this device."
					}
					value={pushEnabled}
					onChange={(next) => {
						void updatePush(next);
					}}
					disabled={savingKey === "pushEnabled"}
				/>
			</SettingsGroup>

			<SettingsGroup title="What to send">
				<SettingsToggleRow
					label="Processing receipts"
					description="Confirm when Solenne processes forwarded email."
					value={prefs?.ingestionReceiptEnabled ?? true}
					onChange={(next) => {
						void update("ingestionReceiptEnabled", next);
					}}
					disabled={
						notificationTypesDisabled || savingKey === "ingestionReceiptEnabled"
					}
				/>
				<SettingsToggleRow
					label="Due reminders"
					description="Remind me when items are due soon or overdue."
					value={prefs?.dueSoonEnabled ?? false}
					onChange={(next) => {
						void update("dueSoonEnabled", next);
					}}
					disabled={notificationTypesDisabled || savingKey === "dueSoonEnabled"}
				/>
				<SettingsToggleRow
					label="Assignment alerts"
					description="Notify me when someone assigns an item to me."
					value={prefs?.assignmentAlertEnabled ?? false}
					onChange={(next) => {
						void update("assignmentAlertEnabled", next);
					}}
					disabled={
						notificationTypesDisabled || savingKey === "assignmentAlertEnabled"
					}
				/>
				<SettingsToggleRow
					label="Weekly digest"
					description="A weekly recap of what's due, waiting, new, and done."
					value={prefs?.digestEnabled ?? false}
					onChange={(next) => {
						void update("digestEnabled", next);
					}}
					disabled={notificationTypesDisabled || savingKey === "digestEnabled"}
				/>
			</SettingsGroup>

			<SettingsGroup title="Test">
				<SettingsRow
					label="Test push notification"
					description="Send a test notification to this device."
					rightSlot={
						<Button
							size="sm"
							variant="outline"
							disabled={!pushEnabled}
							isLoading={isSendingTestPush}
							onPress={() => {
								void sendTest();
							}}
						>
							Send
						</Button>
					}
				/>
			</SettingsGroup>
		</SettingsSubScreen>
	);
};
