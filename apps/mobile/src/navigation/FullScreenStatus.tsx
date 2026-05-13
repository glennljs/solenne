import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type FullScreenStatusProps = {
	body: string;
	title: string;
};

export const FullScreenStatus = ({ body, title }: FullScreenStatusProps) => (
	<SafeAreaView className="bg-cream flex-1">
		<View className="flex-1 justify-center px-[28px]">
			<Text className="text-sage-dark font-mono-medium text-[12px] tracking-[1.6px] mb-[14px] uppercase">
				Solenne mobile
			</Text>
			<Text className="text-espresso font-display text-[32px] leading-[38px] mb-4">
				{title}
			</Text>
			<Text className="text-espresso-75 font-body text-[16px] leading-[24px] max-w-[360px]">
				{body}
			</Text>
		</View>
	</SafeAreaView>
);
