import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { Pressable, Text } from "react-native";

import { solenneColors } from "@/design/tokens";
import { hapticSelection } from "@/lib/haptics";

interface CopyInlineProps {
	onCopy?: () => void;
	text: string;
}

export const CopyInline = ({ onCopy, text }: CopyInlineProps) => {
	const [copied, setCopied] = useState(false);

	const handleCopy = () => {
		Clipboard.setStringAsync(text)
			.then(() => {
				onCopy?.();
				hapticSelection();
				setCopied(true);
				setTimeout(() => setCopied(false), 2000);
			})
			.catch(() => {});
	};

	return (
		<Pressable
			accessibilityLabel={copied ? "Copied" : "Copy"}
			accessibilityRole="button"
			onPress={handleCopy}
			className="flex-row items-center gap-1 rounded-md px-2 py-1"
			style={{ backgroundColor: solenneColors.oatLight }}
		>
			<Ionicons
				name={copied ? "checkmark" : "copy-outline"}
				size={12}
				color={copied ? solenneColors.sage : solenneColors.espresso50}
			/>
			<Text
				className="font-body-medium text-[11px]"
				style={{
					color: copied ? solenneColors.sage : solenneColors.espresso50,
				}}
			>
				{copied ? "Copied" : "Copy"}
			</Text>
		</Pressable>
	);
};
