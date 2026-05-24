import { Feather } from "@expo/vector-icons";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "@/convex/api";
import { fontFamilies } from "@/design/fonts";
import { Button } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { registerPushNotifications } from "@/notifications/registerPushNotifications";

// Final onboarding step. By the time it renders the user already has a
// household, so updating push preferences succeeds (it requires one). Whether
// the user enables or skips, markPushPermissionPrompted advances the flow.
export const NotificationsPrompt = () => {
	const insets = useSafeAreaInsets();
	const registerPushDevice = useMutation(api.notifications.registerPushDevice);
	const updatePrefs = useMutation(api.notifications.updateCurrentPreferences);
	const markPushPrompted = useMutation(
		api.notifications.markPushPermissionPrompted,
	);
	const [isEnabling, setIsEnabling] = useState(false);

	useEffect(() => {
		trackEvent("notifications_onboarding_viewed");
	}, []);

	const handleEnable = async () => {
		if (isEnabling) return;
		setIsEnabling(true);
		try {
			const result = await registerPushNotifications(registerPushDevice);
			await markPushPrompted({});
			if (result.status === "registered") {
				await updatePrefs({ pushEnabled: true });
			}
			trackEvent("notifications_onboarding_enabled");
		} catch (error) {
			// Never trap the user on this step: record the prompt so the flow
			// advances even if registration failed.
			await markPushPrompted({}).catch(() => {});
			console.warn("Push notification onboarding failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setIsEnabling(false);
		}
	};

	const handleSkip = async () => {
		if (isEnabling) return;
		trackEvent("notifications_onboarding_skipped");
		await markPushPrompted({}).catch(() => {});
	};

	return (
		<View
			className="bg-cream flex-1 justify-between px-6"
			style={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }}
		>
			<View className="flex-1 justify-center">
				<View
					className="items-center justify-center rounded-full self-start"
					style={{
						backgroundColor: mixColor(solenneColors.sage, 0.14),
						height: 64,
						width: 64,
					}}
				>
					<Feather name="bell" size={28} color={solenneColors.sageDark} />
				</View>
				<Text className="text-sage-dark font-mono-medium text-[11px] tracking-[1.6px] uppercase mt-8">
					One last thing
				</Text>
				<Text
					style={{
						color: solenneColors.espresso,
						fontFamily: fontFamilies.displayBold,
						fontSize: 34,
						letterSpacing: -0.6,
						lineHeight: 40,
						marginTop: 8,
					}}
				>
					{"Stay ahead\nof deadlines."}
				</Text>
				<Text className="text-espresso-75 font-body text-[16px] leading-[24px] mt-4">
					Turn on notifications so Solenne can ping you when a new permission
					slip, fee, or event needs a tap — and remind you before each deadline.
					You can fine-tune what gets sent in Settings.
				</Text>
			</View>

			<View className="gap-3">
				<Button isLoading={isEnabling} onPress={handleEnable} size="lg">
					Turn on notifications
				</Button>
				<Pressable
					accessibilityLabel="Skip notifications for now"
					accessibilityRole="button"
					disabled={isEnabling}
					hitSlop={12}
					onPress={() => void handleSkip()}
					className="items-center py-2"
				>
					<Text className="text-espresso-50 font-body-medium text-[14px] leading-[20px]">
						Maybe later
					</Text>
				</Pressable>
			</View>
		</View>
	);
};
