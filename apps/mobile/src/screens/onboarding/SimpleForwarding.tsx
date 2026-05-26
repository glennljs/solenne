import { Feather } from "@expo/vector-icons";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fontFamilies } from "@/design/fonts";
import { Button } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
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
}

export const SimpleForwarding = ({
	forwardingAddress = FALLBACK_FORWARDING_ADDRESS,
	onComplete,
}: SimpleForwardingProps) => {
	const insets = useSafeAreaInsets();

	return (
		<View
			className="bg-cream flex-1"
			style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}
		>
			<ScrollView
				className="flex-1"
				contentContainerClassName="px-6 pt-6 pb-8"
				showsVerticalScrollIndicator={false}
			>
				<View
					className="items-center justify-center rounded-full self-start"
					style={{
						backgroundColor: mixColor(solenneColors.sage, 0.14),
						height: 64,
						width: 64,
					}}
				>
					<Feather name="mail" size={28} color={solenneColors.sageDark} />
				</View>

				<Text className="text-sage-dark font-mono-medium text-[11px] tracking-[1.6px] uppercase mt-8">
					Forward to begin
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
					{"Send Solenne\nyour first email."}
				</Text>
				<Text className="text-espresso-75 font-body text-[16px] leading-[24px] mt-4">
					Forward any school notice, fee, or invite to your Solenne address and
					it pulls out the dates, deadlines, and to-dos for you.
				</Text>

				<View
					className="rounded-2xl border p-5 mt-7"
					style={{
						borderColor: solenneColors.oat,
						backgroundColor: solenneColors.surface,
					}}
				>
					<Text className="font-mono-medium text-[10px] uppercase tracking-wider text-espresso-50 mb-2.5">
						Your forwarding address
					</Text>
					<Text
						className="font-mono text-[17px] text-espresso mb-4"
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

				<View className="mt-8 gap-4">
					{STEPS.map((text, index) => (
						<View key={text} className="flex-row items-start gap-3.5">
							<View
								className="h-7 w-7 rounded-full items-center justify-center shrink-0"
								style={{ backgroundColor: mixColor(solenneColors.sage, 0.14) }}
							>
								<Text
									className="font-mono-medium text-[12px]"
									style={{ color: solenneColors.sageDark }}
								>
									{index + 1}
								</Text>
							</View>
							<Text className="flex-1 font-body text-[15px] leading-[22px] text-espresso-75 pt-0.5">
								{text}
							</Text>
						</View>
					))}
				</View>

				<View
					className="rounded-xl px-4 py-3.5 mt-8 flex-row items-start gap-2.5"
					style={{ backgroundColor: solenneColors.oatLight }}
				>
					<Feather
						name="bookmark"
						size={16}
						color={solenneColors.espresso50}
						style={{ marginTop: 2 }}
					/>
					<Text className="flex-1 font-body text-[13px] leading-[19px] text-espresso-75">
						Save it as a contact called{" "}
						<Text className="font-body-medium text-espresso">Solenne</Text> so
						it autocompletes whenever you forward.
					</Text>
				</View>
			</ScrollView>

			<View className="px-6 pt-3">
				<Button onPress={onComplete} size="lg">
					Continue
				</Button>
			</View>
		</View>
	);
};
