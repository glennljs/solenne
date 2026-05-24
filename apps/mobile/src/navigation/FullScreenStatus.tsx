import { ActivityIndicator, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { solenneColors } from "@/design/tokens";

type FullScreenStatusProps = {
	message?: string;
};

export const FullScreenStatus = ({ message }: FullScreenStatusProps) => (
	<SafeAreaView className="bg-cream flex-1">
		<View className="flex-1 items-center justify-center gap-3 px-8">
			<ActivityIndicator color={solenneColors.sageDark} />
			{message ? (
				<Text className="text-espresso-50 font-body text-[14px] leading-[20px] tracking-[0.2px]">
					{message}
				</Text>
			) : null}
		</View>
	</SafeAreaView>
);
