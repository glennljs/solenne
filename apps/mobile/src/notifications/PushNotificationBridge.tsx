import { useConvexAuth, useMutation, useQuery } from "convex/react";
import * as Notifications from "expo-notifications";
import { type Href, router, usePathname } from "expo-router";
import { useEffect, useRef } from "react";

import { api } from "@/convex/api";

import { registerPushNotifications } from "./registerPushNotifications";
import { parsePushNotificationRoute } from "./pushNotificationRouting";

function openPushResponse(response: Notifications.NotificationResponse) {
	const route = parsePushNotificationRoute(
		response.notification.request.content.data,
	);
	if (route) router.push(route as Href);
}

export const PushNotificationBridge = () => {
	const { isAuthenticated, isLoading } = useConvexAuth();
	const pathname = usePathname();
	const currentUser = useQuery(
		api.users.getCurrentUser,
		isAuthenticated ? {} : "skip",
	);
	const currentHousehold = useQuery(
		api.households.getCurrentHousehold,
		isAuthenticated ? {} : "skip",
	);
	const prefs = useQuery(
		api.notifications.getCurrentPreferences,
		isAuthenticated ? {} : "skip",
	);
	const registerPushDevice = useMutation(api.notifications.registerPushDevice);
	const updatePrefs = useMutation(api.notifications.updateCurrentPreferences);
	const markPrompted = useMutation(
		api.notifications.markPushPermissionPrompted,
	);
	const promptedThisSessionRef = useRef(false);

	useEffect(() => {
		const subscription =
			Notifications.addNotificationResponseReceivedListener(openPushResponse);
		const response = Notifications.getLastNotificationResponse();

		if (response) {
			openPushResponse(response);
		}

		return () => {
			subscription.remove();
		};
	}, []);

	useEffect(() => {
		if (isLoading || !isAuthenticated) return;
		if (promptedThisSessionRef.current) return;
		if (!currentUser || !currentHousehold || prefs === undefined) return;
		if (pathname === "/onboarding") return;
		if (currentUser.mobileIntroSeenAt === undefined) return;
		if (currentUser.mobilePushPromptedAt !== undefined) return;
		promptedThisSessionRef.current = true;

		void (async () => {
			try {
				const result = await registerPushNotifications(registerPushDevice);
				if (result.status === "registered") {
					await markPrompted({});
					await updatePrefs({ pushEnabled: true });
					return;
				}
				if (result.status === "denied") {
					await markPrompted({});
				}
			} catch (error) {
				await markPrompted({});
				console.warn("Push notification registration failed", {
					error: error instanceof Error ? error.message : String(error),
				});
			}
		})();
	}, [
		currentHousehold,
		currentUser,
		isAuthenticated,
		isLoading,
		markPrompted,
		pathname,
		prefs,
		registerPushDevice,
		updatePrefs,
	]);

	return null;
};
