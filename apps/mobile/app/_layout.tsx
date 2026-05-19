import "@/global.css";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { ConvexReactClient } from "convex/react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { secureTokenStorage } from "@/auth/secureTokenStorage";
import { fontFamilies, useSolenneFonts } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";
import { getMobileEnv } from "@/env";
import { AppErrorBoundary } from "@/navigation/AppErrorBoundary";
import { HeaderBackButton } from "@/navigation/HeaderBackButton";
import { LoadingFonts } from "@/navigation/LoadingFonts";
import { MissingConfig } from "@/navigation/MissingConfig";
import { PushNotificationBridge } from "@/notifications/PushNotificationBridge";
import { MobilePostHogProvider } from "@/telemetry/MobilePostHogProvider";
import { TelemetryBridge } from "@/telemetry/TelemetryBridge";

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

	return (
		<SafeAreaProvider>
			<GestureHandlerRootView className="flex-1 bg-cream">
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
										<TelemetryBridge />
										<PushNotificationBridge />
										<Stack
											initialRouteName="(tabs)"
											screenOptions={{
												contentStyle: { backgroundColor: solenneColors.cream },
												headerShown: false,
											}}
										>
											<Stack.Screen name="index" />
											<Stack.Screen
												name="(tabs)"
												options={{ title: "Settings" }}
											/>
											<Stack.Screen name="sign-in" />
											<Stack.Screen name="sign-up" />
											<Stack.Screen name="accept-invite" />
											<Stack.Screen name="verify-email" />
											<Stack.Screen name="onboarding" />
											<Stack.Screen
												name="settings/account"
												options={{ ...headerScreenOptions, title: "Account" }}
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
												options={{ ...headerScreenOptions, title: "Household" }}
											/>
										</Stack>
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
			</GestureHandlerRootView>
		</SafeAreaProvider>
	);
}
