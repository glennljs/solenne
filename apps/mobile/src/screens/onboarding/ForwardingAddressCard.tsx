import { Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";
import { CopyButton } from "./CopyButton";

interface ForwardingAddressCardProps {
	address: string;
	onCopy?: () => void;
}

export const ForwardingAddressCard = ({
	address,
	onCopy,
}: ForwardingAddressCardProps) => (
	<View>
		<Text className="font-mono-medium text-[10px] uppercase tracking-wider text-espresso-50 mb-3">
			Your forwarding address
		</Text>
		<View
			className="flex-row items-center gap-3 rounded-lg px-4 py-3"
			style={{ backgroundColor: solenneColors.oatLight }}
		>
			<Text
				className="flex-1 font-mono text-[13px] text-espresso"
				numberOfLines={1}
				adjustsFontSizeToFit
			>
				{address}
			</Text>
			<CopyButton text={address} onCopy={onCopy} />
		</View>
	</View>
);
