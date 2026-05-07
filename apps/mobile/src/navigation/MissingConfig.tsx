import { Text, View } from "react-native";

type MissingConfigProps = {
	missingKeys: string[];
};

export const MissingConfig = ({ missingKeys }: MissingConfigProps) => (
	<View accessibilityRole="alert" className="flex-1 justify-center px-7">
		<Text className="text-sage-dark font-mono-medium text-[12px] tracking-[1.6px] uppercase mb-[14px]">
			Configuration required
		</Text>
		<Text className="text-espresso font-display text-[32px] tracking-[-0.4px] leading-[38px] mb-4">
			Solenne cannot start yet.
		</Text>
		<Text className="text-espresso-75 font-body text-[16px] leading-[24px] max-w-[360px]">
			Add {missingKeys.join(", ")} to the mobile environment and restart Expo.
		</Text>
	</View>
);
