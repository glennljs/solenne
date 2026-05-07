import "@/global.css";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
	SafeAreaProvider,
	SafeAreaView
} from "react-native-safe-area-context";

import { secureTokenStorage } from "@/auth/secureTokenStorage";
import { fontFamilies, useSolenneFonts } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";
import { getMobileEnv } from "@/env";

import { LoadingFonts } from "./LoadingFonts";
import { MissingConfig } from "./MissingConfig";

const headerScreenOptions = {
	headerShown: true,
	headerBackTitle: "Settings",
	headerStyle: { backgroundColor: solenneColors.cream },
	headerShadowVisible: false,
	headerTintColor: solenneColors.sageDark,
	headerTitleStyle: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 16
	}
} as const;

export default function RootLayout() {
	const env = getMobileEnv();
	const fonts = useSolenneFonts();
	const convexUrl = env.status === "ready" ? env.convexUrl : null;
	const convex = useMemo(
		() =>
			convexUrl
				? new ConvexReactClient(convexUrl, {
						unsavedChangesWarning: false
					})
				: null,
		[convexUrl]
	);

	return (
		<SafeAreaProvider>
			<GestureHandlerRootView style={styles.root}>
				<BottomSheetModalProvider>
					<StatusBar style="dark" />
					<View style={styles.root}>
						{env.status === "missing" ? (
							<SafeAreaView style={styles.safeArea}>
								<MissingConfig missingKeys={env.missingKeys} />
							</SafeAreaView>
						) : !fonts.loaded && !fonts.error ? (
							<SafeAreaView style={styles.safeArea}>
								<LoadingFonts />
							</SafeAreaView>
						) : convex ? (
							<ConvexAuthProvider
								client={convex}
								storage={secureTokenStorage}
								storageNamespace={env.convexUrl}
							>
								<Stack
									initialRouteName="(tabs)"
									screenOptions={{ contentStyle: styles.stackContent, headerShown: false }}
								>
									<Stack.Screen name="index" />
									<Stack.Screen name="(tabs)" />
									<Stack.Screen name="sign-in" />
									<Stack.Screen name="sign-up" />
									<Stack.Screen name="onboarding" />
									<Stack.Screen
										name="gallery"
										options={{ ...headerScreenOptions, title: "Design gallery", headerBackTitle: "Settings" }}
									/>
									<Stack.Screen
										name="settings/account"
										options={{ ...headerScreenOptions, title: "Account" }}
									/>
									<Stack.Screen
										name="settings/notifications"
										options={{ ...headerScreenOptions, title: "Notifications" }}
									/>
									<Stack.Screen
										name="settings/connections"
										options={{ ...headerScreenOptions, title: "Connections" }}
									/>
									<Stack.Screen
										name="settings/household"
										options={{ ...headerScreenOptions, title: "Household" }}
									/>
								</Stack>
							</ConvexAuthProvider>
						) : (
							<SafeAreaView style={styles.safeArea}>
								<MissingConfig missingKeys={["EXPO_PUBLIC_CONVEX_URL"]} />
							</SafeAreaView>
						)}
					</View>
				</BottomSheetModalProvider>
			</GestureHandlerRootView>
		</SafeAreaProvider>
	);
}

const styles = StyleSheet.create({
	root: {
		backgroundColor: solenneColors.cream,
		flex: 1
	},
	safeArea: {
		backgroundColor: solenneColors.cream,
		flex: 1
	},
	stackContent: {
		backgroundColor: solenneColors.cream
	}
});
