import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

type StatusPillTone = "neutral" | "success" | "warning" | "danger";

type StatusPillProps = {
	children: ReactNode;
	tone?: StatusPillTone;
};

export const StatusPill = ({ children, tone = "neutral" }: StatusPillProps) => {
	const palette = pillTones[tone];
	return (
		<View
			className="flex-row items-center self-start gap-x-[6px] rounded-full px-[10px] py-1"
			style={{ backgroundColor: palette.background }}
		>
			<View
				className="h-[6px] w-[6px] rounded-full"
				style={{ backgroundColor: palette.dot }}
			/>
			<Text
				className="font-body-medium text-xs"
				style={{ color: palette.text }}
			>
				{children}
			</Text>
		</View>
	);
};

const pillTones: Record<
	StatusPillTone,
	{ background: string; dot: string; text: string }
> = {
	neutral: {
		background: solenneColors.oatLight,
		dot: solenneColors.espresso50,
		text: solenneColors.espresso50,
	},
	success: {
		background: solenneColors.sageLight,
		dot: solenneColors.sage,
		text: solenneColors.sageDark,
	},
	warning: {
		background: mixColor(solenneColors.typePayment, 0.12),
		dot: solenneColors.typePayment,
		text: solenneColors.typePayment,
	},
	danger: {
		background: mixColor(solenneColors.typeDeadline, 0.12),
		dot: solenneColors.typeDeadline,
		text: solenneColors.typeDeadline,
	},
};
