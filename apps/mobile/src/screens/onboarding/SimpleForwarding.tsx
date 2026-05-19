import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { ForwardingAddressCard } from "./ForwardingAddressCard";
import { ForwardingStepLayout } from "./ForwardingStepLayout";

const FALLBACK_FORWARDING_ADDRESS = "lee-family@solenne.app";

const STEPS = [
	{
		step: "1",
		text: "When you get a school email, newsletter, or coach update — forward it to the address above.",
	},
	{
		step: "2",
		text: "Solenne reads the email and extracts dates, deadlines, to-dos, and payments.",
	},
	{
		step: "3",
		text: "Review extracted items on your dashboard and add them to your family calendar.",
	},
];

interface SimpleForwardingProps {
	forwardingAddress?: string;
	onComplete: () => void;
	onSwitchToAdvanced: () => void;
}

export const SimpleForwarding = ({
	forwardingAddress = FALLBACK_FORWARDING_ADDRESS,
	onComplete,
	onSwitchToAdvanced,
}: SimpleForwardingProps) => (
	<ForwardingStepLayout
		iconName="mail-outline"
		title="Simple forwarding"
		subtitle="Forward emails to Solenne when you need to"
	>
		<View
			className="rounded-xl border p-4 mb-5"
			style={{
				borderColor: solenneColors.oat,
				backgroundColor: solenneColors.surface,
			}}
		>
			<ForwardingAddressCard
				address={forwardingAddress}
				onCopy={() =>
					trackEvent("forwarding_address_copied", {
						kind: "address",
						source: "onboarding_simple",
					})
				}
			/>
		</View>

		<View className="mb-5">
			<Text className="font-body-medium text-[13px] text-espresso mb-3">
				How it works
			</Text>
			<View className="gap-3">
				{STEPS.map((item) => (
					<View key={item.step} className="flex-row items-start gap-3">
						<View
							className="h-6 w-6 rounded-full items-center justify-center shrink-0 mt-0.5"
							style={{ backgroundColor: solenneColors.sageLight }}
						>
							<Text
								className="font-body-medium text-[11px]"
								style={{ color: solenneColors.sageDark }}
							>
								{item.step}
							</Text>
						</View>
						<Text className="flex-1 font-body text-[13px] leading-[19px] text-espresso-75">
							{item.text}
						</Text>
					</View>
				))}
			</View>
		</View>

		<View
			className="rounded-xl border px-4 py-4 mb-6"
			style={{
				borderColor: solenneColors.oat,
				backgroundColor: solenneColors.oatLight,
			}}
		>
			<Text className="font-body text-[13px] text-espresso-75">
				<Text className="font-body-medium text-espresso">Tip:</Text> Save the
				forwarding address as a contact called "Solenne" so it autocompletes
				when you forward.
			</Text>
		</View>

		<Pressable
			accessibilityRole="button"
			onPress={onComplete}
			className="flex-row items-center justify-center gap-2 rounded-xl py-3.5"
			style={{ backgroundColor: solenneColors.sage }}
		>
			<Text className="font-body-medium text-[15px] text-white">
				I'll forward emails manually
			</Text>
			<Ionicons name="arrow-forward" size={16} color="white" />
		</Pressable>

		<Pressable
			accessibilityRole="button"
			onPress={onSwitchToAdvanced}
			className="flex-row items-center justify-center gap-2 rounded-xl py-3.5 mt-3 border"
			style={{
				borderColor: solenneColors.sage,
				backgroundColor: solenneColors.surface,
			}}
		>
			<Ionicons name="flash-outline" size={16} color={solenneColors.sage} />
			<Text
				className="font-body-medium text-[15px]"
				style={{ color: solenneColors.sage }}
			>
				Set up Gmail automation instead
			</Text>
		</Pressable>

		<Text className="font-body text-[12px] text-espresso-50 text-center mt-3 mb-2">
			Automation takes ~5 min and needs Gmail settings access.
		</Text>
	</ForwardingStepLayout>
);
