import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import { useAction, useMutation } from "convex/react";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "@/convex/api";
import { fontFamilies } from "@/design/fonts";
import { Button } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { TRIAL_LENGTH_DAYS } from "@/lib/billingPlan";
import { marketingPricingNoteUrl } from "@/lib/marketingUrl";
import {
	ensureRevenueCatConfigured,
	getRevenueCatErrorMessage,
	getRevenueCatIosKey,
	logInRevenueCat,
	PAYWALL_RESULT,
	presentTrialPaywall,
} from "@/lib/revenueCatNative";

// Final, skippable onboarding step (owners of non-entitled households only — see
// getMobileOnboardingState). A branded value screen wraps RevenueCat's
// dashboard-configured paywall so the purchase sheet feels native to onboarding.
// Whether the owner starts the trial or taps "Maybe later", markOnboardingPaywallSeen
// advances the flow; skippers land in the read-only app with a persistent banner.
export const PaywallStep = ({
	householdId,
}: {
	householdId: Id<"households">;
}) => {
	const insets = useSafeAreaInsets();
	const preparePurchase = useMutation(api.billing.preparePurchase);
	const syncBillingState = useAction(api.billing.syncCurrentUserBillingState);
	const markPaywallSeen = useMutation(api.users.markOnboardingPaywallSeen);

	const [isWorking, setIsWorking] = useState(false);
	const [message, setMessage] = useState<string | null>(null);

	const iosKey = getRevenueCatIosKey();
	const purchasesAvailable = Platform.OS === "ios" && Boolean(iosKey);

	useEffect(() => {
		trackEvent("onboarding_paywall_viewed", { surface: "ios" });
	}, []);

	const handleStartTrial = async () => {
		if (isWorking || !purchasesAvailable || !iosKey) return;
		setIsWorking(true);
		setMessage(null);
		try {
			const prepared = await preparePurchase({ householdId });
			ensureRevenueCatConfigured(iosKey);
			await logInRevenueCat(prepared.appUserId);
			trackEvent("billing_checkout_opened", {
				surface: "ios",
				source: "onboarding",
				plan: "none",
				status: "none",
			});
			const result = await presentTrialPaywall();
			if (
				result === PAYWALL_RESULT.PURCHASED ||
				result === PAYWALL_RESULT.RESTORED
			) {
				const synced = await syncBillingState({ householdId });
				trackEvent("billing_checkout_completed", {
					surface: "ios",
					source: "onboarding",
					resultingStatus: synced.status,
				});
				// Mark seen so the flow advances even if entitlement sync lags; the
				// query then resolves to "complete" and drops the owner into the inbox.
				await markPaywallSeen({});
			} else if (result === PAYWALL_RESULT.ERROR) {
				setMessage(
					"Billing could not be started. Please try again or skip for now.",
				);
				trackEvent("billing_checkout_failed", {
					surface: "ios",
					source: "onboarding",
				});
			} else {
				// CANCELLED / NOT_PRESENTED — keep the user on this screen so they can
				// retry or explicitly skip. No state change.
				trackEvent("billing_checkout_canceled", {
					surface: "ios",
					source: "onboarding",
				});
			}
		} catch (error) {
			setMessage(getRevenueCatErrorMessage(error));
			trackEvent("billing_checkout_failed", {
				surface: "ios",
				source: "onboarding",
				error: getRevenueCatErrorMessage(error),
			});
		} finally {
			setIsWorking(false);
		}
	};

	const handleWhyThisPrice = () => {
		trackEvent("billing_pricing_note_clicked", {
			surface: "ios",
			source: "onboarding",
		});
		void WebBrowser.openBrowserAsync(marketingPricingNoteUrl());
	};

	const handleSkip = async () => {
		if (isWorking) return;
		trackEvent("onboarding_paywall_skipped", { surface: "ios" });
		// Advances the flow into the read-only app; the inbox banner keeps the
		// trial offer in front of the user. Never trap them on this step.
		await markPaywallSeen({}).catch(() => {});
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
					<Feather name="unlock" size={28} color={solenneColors.sageDark} />
				</View>
				<Text className="text-sage-dark font-mono-medium text-[11px] tracking-[1.6px] uppercase mt-8">
					{`${TRIAL_LENGTH_DAYS}-day free trial`}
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
					{"Let Solenne\ncatch every email."}
				</Text>
				<Text className="text-espresso-75 font-body text-[16px] leading-[24px] mt-4">
					Start your free trial to turn forwarded emails into reminders, events,
					and tasks for your household. Free for {TRIAL_LENGTH_DAYS} days, then
					cancel anytime.{" "}
					<Text
						accessibilityRole="link"
						onPress={handleWhyThisPrice}
						className="text-sage-dark font-body-medium"
						style={{ textDecorationLine: "underline" }}
					>
						Why this price?
					</Text>{" "}
					Until you start, Solenne stays read-only.
				</Text>

				{message ? (
					<View className="rounded-lg bg-oat-light px-3 py-2 mt-5">
						<Text className="text-espresso-50 font-body text-[13px] leading-[19px]">
							{message}
						</Text>
					</View>
				) : null}

				{!purchasesAvailable ? (
					<View className="rounded-lg bg-oat-light px-3 py-2 mt-5">
						<Text className="text-espresso-50 font-body text-[13px] leading-[19px]">
							Subscriptions aren't available in this build yet. You can continue
							and start your trial later from Settings.
						</Text>
					</View>
				) : null}
			</View>

			<View className="gap-3">
				{purchasesAvailable ? (
					<Button isLoading={isWorking} onPress={handleStartTrial} size="lg">
						{`Start ${TRIAL_LENGTH_DAYS}-day free trial`}
					</Button>
				) : (
					<Button onPress={() => void handleSkip()} size="lg">
						Continue
					</Button>
				)}
				{purchasesAvailable ? (
					<Pressable
						accessibilityLabel="Skip starting a trial for now"
						accessibilityRole="button"
						disabled={isWorking}
						hitSlop={12}
						onPress={() => void handleSkip()}
						className="items-center py-2"
					>
						<Text className="text-espresso-50 font-body-medium text-[14px] leading-[20px]">
							Maybe later
						</Text>
					</Pressable>
				) : null}
			</View>
		</View>
	);
};
