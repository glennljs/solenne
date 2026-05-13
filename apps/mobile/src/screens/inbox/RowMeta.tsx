import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

type FeatherIconName = ComponentProps<typeof Feather>["name"];

type RowMetaProps = {
	icon: FeatherIconName;
	label: string;
	tone?: "muted" | "alert";
};

export const RowMeta = ({ icon, label, tone = "muted" }: RowMetaProps) => {
	const color =
		tone === "alert" ? solenneColors.typeDeadline : solenneColors.espresso50;
	return (
		<View className="items-center flex-row gap-1">
			<Feather name={icon} size={11} color={color} />
			<Text
				className="font-body text-[12px] leading-[16px]"
				style={{ color }}
				numberOfLines={1}
			>
				{label}
			</Text>
		</View>
	);
};
