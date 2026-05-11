import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text } from "react-native";
import clsx from "clsx";

import { mixColor, solenneColors } from "@/design/tokens";
import { hapticSelection } from "@/lib/haptics";

type CopyTextButtonProps = {
	accessibilityLabel: string;
	className?: string;
	copiedLabel?: string;
	disabled?: boolean;
	label: string;
	onCopied?: () => void;
	text: string;
};

export const CopyTextButton = ({
	accessibilityLabel,
	className,
	copiedLabel = "Copied",
	disabled = false,
	label,
	onCopied,
	text,
}: CopyTextButtonProps) => {
	const [copied, setCopied] = useState(false);
	const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const isDisabled = disabled || !text;

	useEffect(
		() => () => {
			if (timeoutRef.current) clearTimeout(timeoutRef.current);
		},
		[],
	);

	const handleCopy = () => {
		if (isDisabled) return;

		Clipboard.setStringAsync(text)
			.then(() => {
				hapticSelection();
				onCopied?.();
				setCopied(true);
				if (timeoutRef.current) clearTimeout(timeoutRef.current);
				timeoutRef.current = setTimeout(() => setCopied(false), 2000);
			})
			.catch(() => {});
	};

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={copied ? copiedLabel : accessibilityLabel}
			disabled={isDisabled}
			onPress={handleCopy}
			style={{
				backgroundColor: copied
					? solenneColors.sage
					: mixColor(solenneColors.sage, 0.12),
			}}
			className={clsx(
				"items-center rounded-full flex-row gap-[6px] px-3 py-[6px]",
				isDisabled && "opacity-50",
				className,
			)}
		>
			<Feather
				name={copied ? "check" : "copy"}
				size={14}
				color={copied ? solenneColors.surface : solenneColors.sageDark}
			/>
			<Text
				className={clsx(
					"font-body-medium text-[12px] leading-[16px]",
					copied ? "text-surface" : "text-sage-dark",
				)}
			>
				{copied ? copiedLabel : label}
			</Text>
		</Pressable>
	);
};
