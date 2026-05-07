import type { ReactNode } from "react";
import { ScrollView } from "react-native";

type ScreenScaffoldProps = {
	children: ReactNode;
};

export const ScreenScaffold = ({ children }: ScreenScaffoldProps) => (
	<ScrollView
		className="bg-cream flex-1"
		contentContainerClassName="items-stretch gap-5 pb-[120px] px-4 pt-3 w-full"
		contentInsetAdjustmentBehavior="automatic"
		showsVerticalScrollIndicator={false}
	>
		{children}
	</ScrollView>
);
