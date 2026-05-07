import type { ReactNode } from "react";
import { ScrollView } from "react-native";

type SettingsSubScreenProps = {
	children: ReactNode;
};

export const SettingsSubScreen = ({ children }: SettingsSubScreenProps) => (
	<ScrollView
		className="bg-cream flex-1"
		contentContainerClassName="gap-5 pb-[80px] px-4 pt-4"
		contentInsetAdjustmentBehavior="automatic"
		showsVerticalScrollIndicator={false}
	>
		{children}
	</ScrollView>
);
