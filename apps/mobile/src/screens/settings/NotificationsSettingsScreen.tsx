import { useMutation, useQuery } from "convex/react";
import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { api } from "@/convex/api";
import { Button } from "@/design/primitives";
import { trackEvent } from "@/lib/analytics";
import { promptOpenNotificationSettings } from "@/notifications/openNotificationSettings";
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
	const hasEnabledPushDevice = useQuery(api.notifications.hasEnabledPushDevice);
	const [savingKey, setSavingKey] = useState<string | null>(null);
	const [pushStatus, setPushStatus] = useState<string | null>(null);
	const [isSendingTestPush, setIsSendingTestPush] = useState(false);
	// OS-level permission, tracked separately from the Convex pref so we can
	// detect when the two disagree (e.g. notifications revoked in iOS Settings).
	const [permissionGranted, setPermissionGranted] = useState<boolean | null>(
		null,
	);
	const healAttemptedRef = useRef(false);

	const pushEnabledPref =
		prefs && "pushEnabled" in prefs ? prefs.pushEnabled : false;

	const refreshPermission = useCallback(async () => {
		const { status } = await Notifications.getPermissionsAsync();
		setPermissionGranted(status === "granted");
	}, []);

	useEffect(() => {
		trackEvent("settings_viewed", { tab: "notifications" });
	}, []);

	// Re-check on mount and whenever the app returns to the foreground, so a
	// permission change made in Settings is reflected when the user comes back.
	useEffect(() => {
		void refreshPermission();
		const subscription = AppState.addEventListener("change", (state) => {
			if (state === "active") void refreshPermission();
		});
		return () => subscription.remove();
	}, [refreshPermission]);

	// Self-heal the pref-enabled-but-no-device case: if push is on and the OS
	// allows it but the server has no enabled device, re-register this one so
	// delivery (and the test button) work instead of failing with noPushDevice.
	useEffect(() => {
		if (permissionGranted !== true) {
			healAttemptedRef.current = false;
			return;
		}
		if (!pushEnabledPref || hasEnabledPushDevice !== false) return;
		if (healAttemptedRef.current) return;
		healAttemptedRef.current = true;
		void registerPushNotifications(registerPushDevice).catch((error) => {
			console.warn("Push device re-registration failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		});
	}, [
		hasEnabledPushDevice,
		permissionGranted,
		pushEnabledPref,
		registerPushDevice,
	]);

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
			await refreshPermission();
			if (result.status !== "registered") {
				if (result.status === "denied") {
					// canAskAgain === false means the OS will no longer prompt, so the
					// only way back on is the Settings app — point the user there.
					if (!result.canAskAgain) promptOpenNotificationSettings();
					setPushStatus(
						result.canAskAgain
							? "Permission was not granted."
							: "Notifications are turned off in your device settings.",
					);
				} else {
					setPushStatus(getPushUnavailableMessage(result.reason));
				}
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
	const pushEnabled = pushEnabledPref;
	const notificationTypesDisabled = !emailEnabled && !pushEnabled;
	// Push is on in the pref but the OS is blocking it — delivery silently fails
	// until this is resolved, so surface it and disable the test action.
	const pushPermissionRevoked = pushEnabled && permissionGranted === false;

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
				{pushPermissionRevoked ? (
					<SettingsRow
						icon="alert-triangle"
						tone="danger"
						label="Notifications are off in device settings"
						description="Turn them on for Solenne to get push notifications on this device."
						rightSlot={
							<Button
								size="sm"
								variant="outline"
								onPress={() => {
									promptOpenNotificationSettings();
								}}
							>
								Open Settings
							</Button>
						}
					/>
				) : null}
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
					description="A weekly recap of what's due, new, and done."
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
							disabled={!pushEnabled || pushPermissionRevoked}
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
