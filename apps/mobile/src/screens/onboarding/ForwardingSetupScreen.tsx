import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { Redirect } from "expo-router";
import { useEffect, useRef } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { openExternalUrl, WEB_APP_URL } from "@/lib/externalLinks";
import { FullScreenStatus } from "@/navigation/FullScreenStatus";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import { ForwardingAddressCard } from "./ForwardingAddressCard";
import { ForwardingStepLayout } from "./ForwardingStepLayout";

// Reachable from Connections settings, the empty Emails tab, and the dev panel.
// Gmail's automatic forwarding and filter settings only exist in desktop Gmail,
// so this screen no longer runs an in-app setup flow — it points to the web app
// (app.solenne.life), where the automation flow lives. Manual forwarding works
// on mobile, so the forwarding address stays visible here.
export const ForwardingSetupScreen = () => {
	const state = useQuery(api.onboarding.getForwardingFilterStepState, {});

	const hasTrackedRef = useRef(false);
	useEffect(() => {
		if (
			!state ||
			(state.applicability !== "pending" &&
				state.applicability !== "completed") ||
			hasTrackedRef.current
		) {
			return;
		}
		hasTrackedRef.current = true;
		trackEvent("forwarding_filter_onboarding_viewed");
	}, [state]);

	if (state === undefined) {
		return <FullScreenStatus message="Loading email setup" />;
	}

	// No household yet — they belong in onboarding, not here.
	if (state.applicability === "noHousehold") {
		return <Redirect href="/onboarding" />;
	}
	// Only the creator manages forwarding; send joiners back to the inbox.
	if (state.applicability === "notCreator") {
		return <Redirect href="/inbox" />;
	}

	return (
		// This route renders with a navigation header (see app/_layout.tsx), so it
		// must NOT use respectSafeArea — that would re-apply the top safe-area inset
		// on top of the header, pushing content down so it looks vertically centered.
		<ScreenScaffold>
			<View className="pt-4">
				<ForwardingStepLayout
					iconName="laptop-outline"
					title="Automatic forwarding"
					subtitle="Set this up on the web, from a computer"
				>
					<View
						className="rounded-xl border p-4 mb-5"
						style={{
							borderColor: solenneColors.oat,
							backgroundColor: solenneColors.oatLight,
						}}
					>
						<Text className="font-body text-[13px] leading-[19px] text-espresso-75">
							Gmail's automatic forwarding and filter settings are only
							available in Gmail on a computer — they can't be changed from the
							mobile app. Open Solenne on the web at{" "}
							<Text className="font-body-medium text-espresso">
								app.solenne.life
							</Text>{" "}
							on a computer and go to email setup to turn it on.
						</Text>
					</View>

					<View
						className="rounded-xl border p-4 mb-5"
						style={{
							borderColor: solenneColors.oat,
							backgroundColor: solenneColors.surface,
						}}
					>
						<ForwardingAddressCard
							address={state.forwardingAddress ?? ""}
							onCopy={() =>
								trackEvent("forwarding_address_copied", {
									kind: "address",
									source: "settings",
								})
							}
						/>
						<Text className="font-body text-[12px] leading-[18px] text-espresso-50 mt-3">
							In the meantime you can forward any email to this address from
							your phone and Solenne will pull out what matters.
						</Text>
					</View>

					<Pressable
						accessibilityRole="link"
						onPress={() => {
							trackEvent("forwarding_web_setup_opened", { source: "settings" });
							void openExternalUrl(WEB_APP_URL);
						}}
						className="flex-row items-center justify-center gap-2 rounded-xl py-3.5"
						style={{ backgroundColor: solenneColors.sage }}
					>
						<Text className="font-body-medium text-[15px] text-white">
							Open Solenne on the web
						</Text>
						<Ionicons name="open-outline" size={16} color="white" />
					</Pressable>
				</ForwardingStepLayout>
			</View>
		</ScreenScaffold>
	);
};
