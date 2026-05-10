import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Pressable, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";

type ForwardingHintProps = {
	address: string;
};

export const ForwardingHint = ({ address }: ForwardingHintProps) => (
	<View
		testID="tour-forwarding"
		className="items-center bg-surface border border-oat rounded-lg flex-row gap-2 px-3 py-2"
	>
		<View className="flex-1 shrink gap-[1px]">
			<Text className="text-espresso-50 font-body-medium text-[10px] tracking-[0.8px] uppercase">
				Forward emails to
			</Text>
			<Text className="text-espresso font-mono-medium text-[12px] leading-[16px]" numberOfLines={1} ellipsizeMode="middle">
				{address}
			</Text>
		</View>
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={`Copy forwarding address ${address}`}
			className="items-center rounded-full flex-row shrink-0 gap-1 px-3 py-[6px]"
			style={{ backgroundColor: mixColor(solenneColors.sage, 0.12) }}
			onPress={() => {
				void Clipboard.setStringAsync(address);
				trackEvent("forwarding_address_copied", {
					kind: "address",
					source: "inbox"
				});
			}}
		>
			<Feather name="copy" size={14} color={solenneColors.sageDark} />
			<Text className="text-sage-dark font-body-medium text-[12px] leading-[16px]">Copy</Text>
		</Pressable>
	</View>
);
