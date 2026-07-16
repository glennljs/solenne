import { Feather } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fontFamilies } from "@/design/fonts";
import { Button } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { AddToContactsButton } from "@/screens/AddToContactsButton";
import { CopyButton } from "./CopyButton";

const FALLBACK_FORWARDING_ADDRESS = "lee-family@solenne.app";

const STEPS = [
	"Forward a school email, newsletter, or coach update to that address.",
	"Solenne reads it and pulls out dates, deadlines, to-dos, and payments.",
	"Review what it found and add it to your family calendar with a tap.",
];

interface SimpleForwardingProps {
	forwardingAddress?: string;
	onComplete: () => void;
	/**
	 * v2 onboarding: replaces the bare "Continue" footer with the live
	 * ForwardingPreviewStatus region. Legacy callers omit it and render
	 * exactly as before.
	 */
	footer?: ReactNode;
}

export const SimpleForwarding = ({
	forwardingAddress = FALLBACK_FORWARDING_ADDRESS,
	onComplete,
	footer,
}: SimpleForwardingProps) => {
	const insets = useSafeAreaInsets();

	return (
		<View
			className="bg-cream flex-1"
			style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}
		>
			<ScrollView
				className="flex-1"
				contentContainerClassName="px-6 pt-2 pb-2"
				showsVerticalScrollIndicator={false}
				alwaysBounceVertical={false}
			>
				<View
					className="items-center justify-center rounded-full self-start"
					style={{
						backgroundColor: mixColor(solenneColors.sage, 0.14),
						height: 44,
						width: 44,
					}}
				>
					<Feather name="mail" size={20} color={solenneColors.sageDark} />
				</View>

				<Text className="text-sage-dark font-mono-medium text-[11px] tracking-[1.6px] uppercase mt-4">
					Forward to begin
				</Text>
				<Text
					style={{
						color: solenneColors.espresso,
						fontFamily: fontFamilies.displayBold,
						fontSize: 28,
						letterSpacing: -0.4,
						lineHeight: 34,
						marginTop: 6,
					}}
				>
					{"Send Solenne\nyour first email."}
				</Text>
				<Text className="text-espresso-75 font-body text-[15px] leading-[21px] mt-4">
					Forward any school notice, fee, or invite to your Solenne address and
					it pulls out the dates, deadlines, and to-dos for you.
				</Text>

				<View
					className="rounded-2xl border p-4 mt-5"
					style={{
						borderColor: solenneColors.oat,
						backgroundColor: solenneColors.surface,
					}}
				>
					<Text className="font-mono-medium text-[10px] uppercase tracking-wider text-espresso-50 mb-1.5">
						Your forwarding address
					</Text>
					<Text
						className="font-mono text-[16px] text-espresso mb-3"
						numberOfLines={1}
						adjustsFontSizeToFit
					>
						{forwardingAddress}
					</Text>
					<CopyButton
						text={forwardingAddress}
						onCopy={() =>
							trackEvent("forwarding_address_copied", {
								kind: "address",
								source: "onboarding_simple",
							})
						}
					/>
				</View>

				<View className="mt-5 gap-3">
					{STEPS.map((text, index) => (
						<View key={text} className="flex-row items-start gap-3.5">
							<View
								className="h-6 w-6 rounded-full items-center justify-center shrink-0"
								style={{ backgroundColor: mixColor(solenneColors.sage, 0.14) }}
							>
								<Text
									className="font-mono-medium text-[11px]"
									style={{ color: solenneColors.sageDark }}
								>
									{index + 1}
								</Text>
							</View>
							<Text className="flex-1 font-body text-[14px] leading-[20px] text-espresso-75 pt-0.5">
								{text}
							</Text>
						</View>
					))}
				</View>

				<View
					className="rounded-xl px-4 py-3 mt-5 gap-2"
					style={{ backgroundColor: solenneColors.oatLight }}
				>
					<View className="flex-row items-start gap-2.5">
						<Feather
							name="bookmark"
							size={16}
							color={solenneColors.espresso50}
							style={{ marginTop: 1 }}
						/>
						<Text className="flex-1 font-body text-[13px] leading-[19px] text-espresso-75">
							Save it as a contact called{" "}
							<Text className="font-body-medium text-espresso">Solenne</Text> so
							it autocompletes whenever you forward.
						</Text>
					</View>
					<AddToContactsButton
						forwardingAddress={forwardingAddress}
						source="onboarding_simple"
					/>
				</View>
			</ScrollView>

			{footer ?? (
				<View className="px-6 pt-3">
					<Button onPress={onComplete} size="lg">
						Continue
					</Button>
				</View>
			)}
		</View>
	);
};
