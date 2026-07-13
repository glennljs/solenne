import { Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors } from "@/design/tokens";

export type EmailStatusChipTone =
	| "pending"
	| "added"
	| "dismissed"
	| "processing"
	| "withheld"
	| "failed";

type EmailStatusChipProps = {
	tone: EmailStatusChipTone;
	label: string;
};

export const EmailStatusChip = ({ tone, label }: EmailStatusChipProps) => {
	const palette = chipPalette[tone];
	return (
		<View
			className="rounded-full px-[10px] py-[3px]"
			style={{ backgroundColor: palette.background }}
		>
			<Text
				style={[{ fontFamily: fontFamilies.bodyMedium, color: palette.text }]}
				className="text-[12px] leading-[16px]"
			>
				{label}
			</Text>
		</View>
	);
};

const chipPalette: Record<
	EmailStatusChipTone,
	{ background: string; text: string }
> = {
	pending: {
		background: mixColor(solenneColors.typePayment, 0.16),
		text: solenneColors.typePayment,
	},
	added: {
		background: solenneColors.sageLight,
		text: solenneColors.sageDark,
	},
	dismissed: {
		background: solenneColors.oatLight,
		text: solenneColors.espresso50,
	},
	processing: {
		background: mixColor(solenneColors.typePayment, 0.12),
		text: solenneColors.typePayment,
	},
	withheld: {
		background: solenneColors.oatLight,
		text: solenneColors.espresso75,
	},
	failed: {
		background: mixColor(solenneColors.typeDeadline, 0.1),
		text: solenneColors.typeDeadline,
	},
};
