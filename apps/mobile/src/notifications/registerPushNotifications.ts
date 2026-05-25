import * as Application from "expo-application";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
	handleNotification: async () => ({
		shouldPlaySound: true,
		shouldSetBadge: false,
		shouldShowBanner: true,
		shouldShowList: true,
	}),
});

type RegisterPushDevice = (args: {
	token: string;
	platform: "ios" | "android" | "unknown";
	deviceId?: string;
	deviceName?: string;
	appVersion?: string;
	buildNumber?: string;
	projectId?: string;
}) => Promise<unknown>;

type RegisterPushNotificationsResult =
	| { status: "registered"; token: string }
	| { status: "denied"; canAskAgain: boolean }
	| { status: "unavailable"; reason: string };

const MISSING_IOS_PUSH_ENTITLEMENT = "missing_ios_push_entitlement";

const getProjectId = () =>
	Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

const getPlatform = () => {
	if (Platform.OS === "ios" || Platform.OS === "android") return Platform.OS;
	return "unknown";
};

const getErrorMessage = (error: unknown) =>
	error instanceof Error ? error.message : String(error);

const isMissingIosPushEntitlementError = (error: unknown) =>
	getErrorMessage(error).includes("aps-environment");

export async function registerPushNotifications(
	registerPushDevice: RegisterPushDevice,
): Promise<RegisterPushNotificationsResult> {
	if (Platform.OS === "android") {
		await Notifications.setNotificationChannelAsync("default", {
			name: "Default",
			importance: Notifications.AndroidImportance.MAX,
		});
	}

	const existingPermission = await Notifications.getPermissionsAsync();
	let finalStatus = existingPermission.status;
	let canAskAgain = existingPermission.canAskAgain;
	// Only request when the OS will actually show a prompt. Once notifications
	// are blocked, requestPermissionsAsync() resolves to denied without a prompt,
	// and the user can only re-enable from the system Settings app.
	if (finalStatus !== "granted" && canAskAgain) {
		const requestedPermission = await Notifications.requestPermissionsAsync();
		finalStatus = requestedPermission.status;
		canAskAgain = requestedPermission.canAskAgain;
	}

	if (finalStatus !== "granted") {
		return { status: "denied", canAskAgain };
	}

	const projectId = getProjectId();
	if (!projectId) {
		return { status: "unavailable", reason: "missing_project_id" };
	}

	let token: string;
	try {
		token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
	} catch (error) {
		if (isMissingIosPushEntitlementError(error)) {
			return {
				status: "unavailable",
				reason: MISSING_IOS_PUSH_ENTITLEMENT,
			};
		}
		throw error;
	}
	await registerPushDevice({
		token,
		platform: getPlatform(),
		deviceId: Application.applicationId ?? undefined,
		deviceName: Device.deviceName ?? Device.modelName ?? undefined,
		appVersion:
			Application.nativeApplicationVersion ??
			Constants.expoConfig?.version ??
			undefined,
		buildNumber: Application.nativeBuildVersion ?? undefined,
		projectId,
	});

	return { status: "registered", token };
}
