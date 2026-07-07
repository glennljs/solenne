import { NativeModules, Platform } from "react-native";
import { Settings } from "react-native-fbsdk-next";

export type MetaAppEventsConfig = {
	appId?: string;
	clientToken?: string;
};

let initialized = false;

const warnInDev = (message: string, error?: unknown) => {
	if (__DEV__) {
		console.warn(message, error);
	}
};

export const initializeMetaAppEvents = ({
	appId,
	clientToken,
}: MetaAppEventsConfig): void => {
	if (initialized || Platform.OS !== "ios" || !appId || !clientToken) {
		return;
	}

	if (!NativeModules.FBSettings) {
		warnInDev(
			"Meta App Events native module is unavailable. Use a rebuilt development, preview, or production client.",
		);
		return;
	}

	try {
		Settings.setAppID(appId);
		Settings.setClientToken(clientToken);
		Settings.setAppName("Solenne");
		Settings.setAutoLogAppEventsEnabled(true);
		Settings.setAdvertiserIDCollectionEnabled(false);
		try {
			void Settings.setAdvertiserTrackingEnabled(false).catch((error) => {
				warnInDev("Meta advertiser tracking disable call failed.", error);
			});
		} catch (error) {
			warnInDev("Meta advertiser tracking disable call failed.", error);
		}
		Settings.initializeSDK();
		initialized = true;
	} catch (error) {
		warnInDev("Meta App Events initialization failed.", error);
	}
};
