import * as Linking from "expo-linking";
import { Alert } from "react-native";

const DEFAULT_MESSAGE =
	"Notifications are turned off for Solenne. Turn them on in Settings to get push notifications on this device.";

// Once iOS notifications are blocked, the in-app permission prompt no longer
// appears, so re-enabling has to happen in the system Settings app. This nudges
// the user there directly instead of leaving the toggle silently stuck off.
export const promptOpenNotificationSettings = (message = DEFAULT_MESSAGE) => {
	Alert.alert("Turn on notifications", message, [
		{ text: "Not now", style: "cancel" },
		{
			text: "Open Settings",
			isPreferred: true,
			onPress: () => {
				void Linking.openSettings();
			},
		},
	]);
};
