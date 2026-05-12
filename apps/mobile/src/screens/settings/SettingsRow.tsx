import { Feather } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

export type SettingsFeatherIconName = ComponentProps<typeof Feather>["name"];
type SettingsRowTone = "neutral" | "danger" | "accent";

type SettingsRowProps = {
	icon?: SettingsFeatherIconName;
	iconBackground?: string;
	iconColor?: string;
	label: string;
	description?: string;
	value?: string;
	rightSlot?: ReactNode;
	onPress?: () => void;
	disabled?: boolean;
	showChevron?: boolean;
	tone?: SettingsRowTone;
};

export const SettingsRow = ({
	icon,
	iconBackground,
	iconColor,
	label,
	description,
	value,
	rightSlot,
	onPress,
	disabled,
	showChevron,
	tone = "neutral",
}: SettingsRowProps) => {
	const labelColor =
		tone === "danger"
			? solenneColors.typeDeadline
			: tone === "accent"
				? solenneColors.sageDark
				: solenneColors.espresso;

	const content = (
		<View
			className={`flex-row items-center gap-3 min-h-[48px] px-3 py-3${!icon ? " pl-4" : ""}`}
		>
			{icon ? (
				<View
					className="items-center justify-center rounded-md h-[28px] w-[28px]"
					style={{ backgroundColor: iconBackground ?? solenneColors.oatLight }}
				>
					<Feather
						name={icon}
						size={15}
						color={iconColor ?? solenneColors.espresso}
					/>
				</View>
			) : null}
			<View className="flex-1 gap-[2px]">
				<Text
					className="font-body-medium text-[15px] leading-[20px]"
					style={{ color: labelColor }}
					numberOfLines={1}
				>
					{label}
				</Text>
				{description ? (
					<Text
						className="text-espresso-50 font-body text-[12px] leading-[16px]"
						numberOfLines={2}
					>
						{description}
					</Text>
				) : null}
			</View>
			<View className="flex-row items-center shrink-0 gap-2">
				{value ? (
					<Text
						className="text-espresso-50 font-body text-[14px] leading-[18px] max-w-[180px]"
						numberOfLines={1}
					>
						{value}
					</Text>
				) : null}
				{rightSlot}
				{showChevron ? (
					<Feather name="chevron-right" size={18} color={solenneColors.stone} />
				) : null}
			</View>
		</View>
	);

	if (!onPress) {
		return <View className="bg-transparent">{content}</View>;
	}

	return (
		<Pressable
			accessibilityRole="button"
			disabled={disabled}
			onPress={onPress}
			className="bg-transparent active:bg-oat-light"
		>
			{content}
		</Pressable>
	);
};
