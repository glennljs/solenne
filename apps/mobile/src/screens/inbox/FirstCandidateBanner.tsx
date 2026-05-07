import { Feather } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

type FirstCandidateBannerProps = {
	firstName: string;
};

export const FirstCandidateBanner = ({ firstName }: FirstCandidateBannerProps) => (
	<View
		className="items-start flex-row gap-3 rounded-lg border px-3 py-3"
		style={{
			backgroundColor: mixColor(solenneColors.sage, 0.1),
			borderColor: mixColor(solenneColors.sage, 0.22)
		}}
	>
		<Feather name="mail" size={16} color={solenneColors.sageDark} />
		<View className="flex-1 gap-[2px]">
			<Text className="text-sage-dark font-body-bold text-[14px] leading-[20px]">First review is ready</Text>
			<Text className="text-espresso-75 font-body text-[13px] leading-[18px]">
				Approve the school form to keep {firstName}'s week current.
			</Text>
		</View>
	</View>
);
