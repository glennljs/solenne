import { ActivityIndicator, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

export const RefreshStatus = () => (
	<View className="items-center flex-row gap-2 px-1">
		<ActivityIndicator color={solenneColors.sageDark} size="small" />
		<Text className="text-espresso-50 font-body-medium text-[12px] leading-[16px]">
			Updating calendar
		</Text>
	</View>
);
