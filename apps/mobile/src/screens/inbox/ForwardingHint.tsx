import { Text, View } from "react-native";

import { trackEvent } from "@/lib/analytics";
import { CopyTextButton } from "@/screens/CopyTextButton";

type ForwardingHintProps = {
	address: string;
};

export const ForwardingHint = ({ address }: ForwardingHintProps) => (
	<View
		testID="tour-forwarding"
		className="bg-surface border border-oat rounded-lg gap-2 px-3 py-2"
	>
		<View className="items-center flex-row gap-2">
			<View className="flex-1 shrink gap-[1px]">
				<Text className="text-espresso-50 font-body-medium text-[10px] tracking-[0.8px] uppercase">
					Forward emails to
				</Text>
				<Text
					className="text-espresso font-mono-medium text-[12px] leading-[16px]"
					numberOfLines={1}
					ellipsizeMode="middle"
				>
					{address}
				</Text>
			</View>
			<CopyTextButton
				accessibilityLabel={`Copy forwarding address ${address}`}
				className="shrink-0"
				label="Copy"
				onCopied={() => {
					trackEvent("forwarding_address_copied", {
						kind: "address",
						source: "inbox",
					});
				}}
				text={address}
			/>
		</View>
	</View>
);
