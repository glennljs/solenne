import { Feather } from "@expo/vector-icons";
import { type ComponentProps } from "react";
import { Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors } from "@/design/tokens";

type FeatherIconName = ComponentProps<typeof Feather>["name"];
export type SectionTone = "alert" | "neutral" | "muted";

const sectionTonePalette: Record<
	SectionTone,
	{ icon: string; title: string; countBg: string; countText: string }
> = {
	alert: {
		icon: solenneColors.typeDeadline,
		title: solenneColors.espresso,
		countBg: mixColor(solenneColors.typeDeadline, 0.14),
		countText: solenneColors.typeDeadline
	},
	neutral: {
		icon: solenneColors.espresso50,
		title: solenneColors.espresso,
		countBg: solenneColors.oatLight,
		countText: solenneColors.espresso75
	},
	muted: {
		icon: solenneColors.espresso50,
		title: solenneColors.espresso75,
		countBg: solenneColors.oat,
		countText: solenneColors.espresso50
	}
};

type SectionEyebrowProps = {
	title: string;
	count: number;
	tone: SectionTone;
	icon: FeatherIconName;
};

export const SectionEyebrow = ({ title, count, tone, icon }: SectionEyebrowProps) => {
	const palette = sectionTonePalette[tone];
	return (
		<View className="items-center flex-row gap-2 pb-2 px-1">
			<Feather name={icon} size={13} color={palette.icon} />
			<Text
				className="flex-1 font-body-bold text-[12px] tracking-[1.2px] uppercase"
				style={{ color: palette.title }}
			>
				{title}
			</Text>
			<View className="rounded-full px-2 py-[2px]" style={{ backgroundColor: palette.countBg }}>
				<Text
					className="font-body-bold text-[11px] leading-[14px]"
					style={{ color: palette.countText }}
				>
					{count}
				</Text>
			</View>
		</View>
	);
};
