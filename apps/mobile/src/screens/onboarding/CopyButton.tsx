import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { Pressable, Text } from "react-native";

import { solenneColors } from "@/design/tokens";
import { hapticSelection } from "@/lib/haptics";

interface CopyButtonProps {
	onCopy?: () => void;
	text: string;
}

export const CopyButton = ({ onCopy, text }: CopyButtonProps) => {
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
			accessibilityLabel={copied ? "Copied" : "Copy address"}
			accessibilityRole="button"
			onPress={handleCopy}
			className="flex-row items-center gap-1.5 rounded-lg px-3 py-2"
			style={{
				backgroundColor: copied ? solenneColors.sage : solenneColors.sageLight,
			}}
		>
			<Ionicons
				name={copied ? "checkmark" : "copy-outline"}
				size={16}
				color={copied ? solenneColors.surface : solenneColors.sageDark}
			/>
			<Text
				className="font-body-medium text-[13px]"
				style={{
					color: copied ? solenneColors.surface : solenneColors.sageDark,
				}}
			>
				{copied ? "Copied!" : "Copy address"}
			</Text>
		</Pressable>
	);
};
