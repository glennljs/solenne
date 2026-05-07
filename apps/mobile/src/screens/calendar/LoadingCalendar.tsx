import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

export const LoadingCalendar = () => (
	<View
		className="items-center bg-surface border-oat rounded-lg gap-3 justify-center min-h-[220px]"
		style={{ borderWidth: StyleSheet.hairlineWidth }}
	>
		<ActivityIndicator color={solenneColors.sageDark} />
		<Text className="text-espresso-75 font-body-medium text-[14px] leading-[20px]">
			Loading calendar
		</Text>
	</View>
);
