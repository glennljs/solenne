import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

type BadgeTone = "neutral" | "success" | "warning" | "danger";

type BadgeProps = {
	children: ReactNode;
	tone?: BadgeTone;
};

export const Badge = ({ children, tone = "neutral" }: BadgeProps) => {
	const palette = badgeTones[tone];
	return (
		<View
			className="self-center rounded-full px-[10px] py-1"
			style={{ backgroundColor: palette.background }}
		>
			<Text
				className="font-body-medium text-xs"
				style={{ color: palette.text }}
			>
				{children}
			</Text>
		</View>
	);
};

const badgeTones: Record<BadgeTone, { background: string; text: string }> = {
	neutral: {
		background: solenneColors.oatLight,
		text: solenneColors.espresso50,
	},
	success: {
		background: solenneColors.sageLight,
		text: solenneColors.sageDark,
	},
	warning: {
		background: mixColor(solenneColors.typePayment, 0.12),
		text: solenneColors.typePayment,
	},
	danger: {
		background: mixColor(solenneColors.typeDeadline, 0.12),
		text: solenneColors.typeDeadline,
	},
};
