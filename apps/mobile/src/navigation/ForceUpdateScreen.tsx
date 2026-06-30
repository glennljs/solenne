import { Feather } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, Card } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import type { AppVersionPolicy } from "@/lib/appVersionPolicy";
import { openExternalUrl } from "@/lib/externalLinks";

type ForceUpdateScreenProps = {
	policy: AppVersionPolicy;
};

const storeLabel = (platform: AppVersionPolicy["platform"]) => {
	if (platform === "ios") return "Open App Store";
	if (platform === "android") return "Open Play Store";
	return "Open store";
};

const badgeTint = mixColor(solenneColors.sage, 0.12);
const badgeBorder = mixColor(solenneColors.sage, 0.22);

export const ForceUpdateScreen = ({ policy }: ForceUpdateScreenProps) => {
	const storeUrl = policy.update.storeUrl;
	const currentVersion = policy.current.appVersion;
	const minimumVersion = policy.minimum.appVersion;
	const showVersions = Boolean(currentVersion || minimumVersion);

	return (
		<SafeAreaView className="bg-cream flex-1">
			<View className="flex-1 px-7 pb-8">
				<View className="items-center flex-row gap-2 pt-8">
					<View className="items-center bg-sage rounded-full h-[28px] justify-center w-[28px]">
						<Text className="text-surface font-display text-[16px] leading-[20px]">
							S
						</Text>
					</View>
					<Text className="text-espresso font-display text-[20px]">
						Solenne
					</Text>
				</View>

				<View className="flex-1 justify-center gap-7">
					<View
						className="h-16 w-16 items-center justify-center rounded-2xl border"
						style={{
							backgroundColor: badgeTint,
							borderColor: badgeBorder,
						}}
					>
						<Feather
							name="download-cloud"
							size={28}
							color={solenneColors.sage}
						/>
					</View>

					<View className="gap-3">
						<View className="items-center bg-sage-light self-start rounded-full flex-row gap-2 px-3 py-1">
							<View className="bg-sage rounded-full h-[6px] w-[6px]" />
							<Text className="text-sage-dark font-body-medium text-[12px]">
								Update required
							</Text>
						</View>
						<Text className="text-espresso font-display text-[34px] leading-[40px] max-w-[340px]">
							A new Solenne is ready
						</Text>
						<Text className="text-espresso-75 font-body text-[16px] leading-[24px] max-w-[360px]">
							{policy.update.message ||
								"This version is no longer supported. Update to the latest release to keep your family inbox in sync."}
						</Text>
					</View>

					{showVersions ? (
						<Card padding="md" className="gap-3">
							<View className="items-center flex-row justify-between">
								<Text className="text-espresso-50 font-mono-medium text-[11px] uppercase tracking-wider">
									Installed
								</Text>
								<Text className="text-espresso-75 font-body-medium text-[14px]">
									{currentVersion ?? "Unknown"}
								</Text>
							</View>
							<View
								style={{
									height: StyleSheet.hairlineWidth,
									backgroundColor: solenneColors.oat,
								}}
							/>
							<View className="items-center flex-row justify-between">
								<Text className="text-sage-dark font-mono-medium text-[11px] uppercase tracking-wider">
									Required
								</Text>
								<Text className="text-sage font-body-bold text-[14px]">
									{minimumVersion ?? "Latest"}
								</Text>
							</View>
						</Card>
					) : null}
				</View>

				<View className="gap-3">
					<Button
						disabled={!storeUrl}
						size="lg"
						trailingIcon={
							<Feather
								name="arrow-up-right"
								size={18}
								color={solenneColors.surface}
							/>
						}
						onPress={() => {
							if (storeUrl) void openExternalUrl(storeUrl);
						}}
					>
						{storeLabel(policy.platform)}
					</Button>
					{storeUrl ? null : (
						<Text className="text-espresso-50 font-body text-[13px] leading-[18px] text-center">
							Open the app store on this device and update Solenne to continue.
						</Text>
					)}
				</View>
			</View>
		</SafeAreaView>
	);
};
