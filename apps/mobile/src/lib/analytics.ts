import type { AnalyticsEvents } from "@solenne/analytics";
import * as Application from "expo-application";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { getPostHogClient } from "@/lib/posthog";

const getMobileEventProperties = () => ({
	app_id: Application.applicationId ?? Constants.expoConfig?.slug ?? "solenne",
	app_version:
		Application.nativeApplicationVersion ??
		Constants.expoConfig?.version ??
		"0.0.0",
	build_number: Application.nativeBuildVersion ?? "development",
	platform: Platform.OS,
	runtime: "mobile",
});

export function trackEvent<T extends keyof AnalyticsEvents>(
	name: T,
	properties?: AnalyticsEvents[T],
): void {
	const posthog = getPostHogClient();

	if (!posthog) {
		console.log("No posthog client, tracking event:", name, properties);
		return;
	}

	posthog.capture(name, {
		...getMobileEventProperties(),
		...properties,
	});
}
