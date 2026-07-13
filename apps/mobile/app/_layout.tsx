import "@/global.css";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { ConvexReactClient, useConvexAuth, useQuery } from "convex/react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { secureTokenStorage } from "@/auth/secureTokenStorage";
import { RevenueCatBridge } from "@/billing/RevenueCatBridge";
import { api } from "@/convex/api";
import { fontFamilies, useSolenneFonts } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";
import { getMobileEnv } from "@/env";
import { useAppVersionPolicy } from "@/lib/appVersionPolicy";
import { AppErrorBoundary } from "@/navigation/AppErrorBoundary";
import { ForceUpdateScreen } from "@/navigation/ForceUpdateScreen";
import { FullScreenStatus } from "@/navigation/FullScreenStatus";
import { HeaderBackButton } from "@/navigation/HeaderBackButton";
import { LoadingFonts } from "@/navigation/LoadingFonts";
import { MissingConfig } from "@/navigation/MissingConfig";
import { UndoToastHost } from "@/navigation/UndoToastHost";
import { PushNotificationBridge } from "@/notifications/PushNotificationBridge";
import { MetaAppEventsBridge } from "@/telemetry/MetaAppEventsBridge";
import { MobilePostHogProvider } from "@/telemetry/MobilePostHogProvider";
import { TelemetryBridge } from "@/telemetry/TelemetryBridge";
import { WidgetSyncBridge } from "@/widgets/WidgetSyncBridge";

// Hold the native splash until the boot gate knows where to route, so a cold
// start goes splash -> destination with no loading-spinner flash. No-ops in
// builds without the native module (auto-hides on first frame instead).
void SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ fade: true });

// Hides the native splash once auth (and, when signed in, onboarding) resolve.
// Mounted inside ConvexAuthProvider so it can read auth + warm the onboarding
// query cache that AuthenticatedRouteGate reads. Runs on every cold start
// regardless of which route was opened, so the splash never hangs.
const SplashGate = () => {
	const { isAuthenticated, isLoading } = useConvexAuth();
	const onboarding = useQuery(
		api.onboarding.getMobileOnboardingState,
		isAuthenticated ? {} : "skip",
	);
	const booted = !isLoading && (!isAuthenticated || onboarding !== undefined);

	useEffect(() => {
		if (booted) {
			void SplashScreen.hideAsync().catch(() => {});
		}
	}, [booted]);

	return null;
};

const headerScreenOptions = {
	headerShown: true,
	headerBackVisible: false,
	headerLeft: () => <HeaderBackButton title="Settings" />,
	headerStyle: { backgroundColor: solenneColors.cream },
	headerShadowVisible: false,
	headerTintColor: solenneColors.sageDark,
	headerTitleStyle: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 16,
	},
} as const;

export default function RootLayout() {
	const env = getMobileEnv();
	const fonts = useSolenneFonts();
	const convexUrl = env.status === "ready" ? env.convexUrl : null;
	const convex = useMemo(
		() =>
			convexUrl
				? new ConvexReactClient(convexUrl, {
						unsavedChangesWarning: false,
					})
				: null,
		[convexUrl],
	);
	const appVersionPolicy = useAppVersionPolicy(convex);

	const isCheckingAppVersion =
		env.status === "ready" && appVersionPolicy.status === "loading";
	const forcedUpdatePolicy =
		appVersionPolicy.status === "ready" &&
		appVersionPolicy.policy.update.required
			? appVersionPolicy.policy
			: null;
	const showsConfigError =
		env.status === "missing" ||
		isCheckingAppVersion ||
		Boolean(forcedUpdatePolicy) ||
		((fonts.loaded || Boolean(fonts.error)) && !convex);

	// The MissingConfig / no-client branches render outside ConvexAuthProvider, so
	// SplashGate never mounts there — hide the splash directly so it can't hang.
	useEffect(() => {
		if (showsConfigError) {
			void SplashScreen.hideAsync().catch(() => {});
		}
	}, [showsConfigError]);

	return (
		<SafeAreaProvider>
			<GestureHandlerRootView className="flex-1 bg-cream">
				<KeyboardProvider>
					<StatusBar style="dark" />
					<View className="flex-1 bg-cream">
						{env.status === "missing" ? (
							<SafeAreaView className="flex-1 bg-cream">
								<MissingConfig missingKeys={env.missingKeys} />
							</SafeAreaView>
						) : !fonts.loaded && !fonts.error ? (
							<SafeAreaView className="flex-1 bg-cream">
								<LoadingFonts />
							</SafeAreaView>
						) : isCheckingAppVersion ? (
							<FullScreenStatus message="Checking for updates" />
						) : forcedUpdatePolicy ? (
							<ForceUpdateScreen policy={forcedUpdatePolicy} />
						) : convex ? (
							<MobilePostHogProvider
								apiKey={env.posthogKey}
								host={env.posthogHost}
							>
								<AppErrorBoundary>
									<ConvexAuthProvider
										client={convex}
										storage={secureTokenStorage}
										storageNamespace={env.convexUrl}
									>
										<BottomSheetModalProvider>
											<SplashGate />
											<MetaAppEventsBridge
												appId={env.metaAppId}
												clientToken={env.metaClientToken}
											/>
											<TelemetryBridge />
											<PushNotificationBridge />
											<RevenueCatBridge />
											<WidgetSyncBridge />
											<Stack
												initialRouteName="(tabs)"
												screenOptions={{
													contentStyle: {
														backgroundColor: solenneColors.cream,
													},
													headerShown: false,
												}}
											>
												<Stack.Screen
													name="index"
													options={{ animation: "none" }}
												/>
												<Stack.Screen
													name="(tabs)"
													options={{ title: "Settings", animation: "none" }}
												/>
												<Stack.Screen
													name="sign-in"
													options={{ animation: "none" }}
												/>
												<Stack.Screen
													name="sign-up"
													options={{ animation: "none" }}
												/>
												<Stack.Screen name="accept-invite" />
												<Stack.Screen
													name="ask"
													options={{
														presentation: "fullScreenModal",
														animation: "slide_from_bottom",
													}}
												/>
												<Stack.Screen
													name="task"
													options={{
														presentation: "fullScreenModal",
														animation: "slide_from_bottom",
													}}
												/>
												<Stack.Screen
													name="search"
													options={{
														presentation: "fullScreenModal",
														animation: "slide_from_bottom",
													}}
												/>
												<Stack.Screen
													name="reprocess-email"
													options={{
														// Native form sheet so the email content stays
														// visible behind the guidance form.
														presentation: "formSheet",
														sheetAllowedDetents: "fitToContents",
														sheetGrabberVisible: true,
														sheetCornerRadius: 20,
													}}
												/>
												<Stack.Screen
													name="verify-email"
													options={{ animation: "none" }}
												/>
												<Stack.Screen
													name="reset-password"
													options={{ animation: "none" }}
												/>
												<Stack.Screen
													name="onboarding"
													options={{ animation: "none" }}
												/>
												<Stack.Screen
													name="forwarding"
													options={{
														...headerScreenOptions,
														title: "Email setup",
														headerLeft: () => <HeaderBackButton title="Back" />,
													}}
												/>
												<Stack.Screen
													name="settings/account"
													options={{ ...headerScreenOptions, title: "Account" }}
												/>
												<Stack.Screen
													name="settings/change-password"
													options={{
														...headerScreenOptions,
														title: "Change password",
													}}
												/>
												<Stack.Screen
													name="settings/notifications"
													options={{
														...headerScreenOptions,
														title: "Notifications",
													}}
												/>
												<Stack.Screen
													name="settings/connections"
													options={{
														...headerScreenOptions,
														title: "Connections",
													}}
												/>
												<Stack.Screen
													name="settings/household"
													options={{
														...headerScreenOptions,
														title: "Household",
													}}
												/>
												<Stack.Screen
													name="settings/billing"
													options={{
														...headerScreenOptions,
														title: "Billing",
													}}
												/>
												<Stack.Screen
													name="settings/get-started"
													options={{
														...headerScreenOptions,
														title: "Get started",
													}}
												/>
												<Stack.Screen
													name="settings/widget"
													options={{
														...headerScreenOptions,
														title: "Home screen widget",
													}}
												/>
											</Stack>
											<UndoToastHost />
										</BottomSheetModalProvider>
									</ConvexAuthProvider>
								</AppErrorBoundary>
							</MobilePostHogProvider>
						) : (
							<SafeAreaView className="flex-1 bg-cream">
								<MissingConfig missingKeys={["EXPO_PUBLIC_CONVEX_URL"]} />
							</SafeAreaView>
						)}
					</View>
				</KeyboardProvider>
			</GestureHandlerRootView>
		</SafeAreaProvider>
	);
}
