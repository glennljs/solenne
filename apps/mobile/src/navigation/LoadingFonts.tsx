import { Text, View } from "react-native";

export const LoadingFonts = () => (
	<View className="flex-1 justify-center px-7">
		<Text className="text-sage-dark font-mono-medium text-[12px] tracking-[1.6px] uppercase mb-[14px]">
			Solenne mobile
		</Text>
		<Text className="text-espresso font-display text-[32px] tracking-[-0.4px] leading-[38px] mb-4">
			Loading Solenne typography.
		</Text>
		<Text className="text-espresso-75 font-body text-[16px] leading-[24px] max-w-[360px]">
			Preparing Fraunces, DM Sans, and IBM Plex Mono.
		</Text>
	</View>
);
