import { forwardRef } from "react";
import type { ReactNode } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ScreenScaffoldProps = {
	children: ReactNode;
};

const TOP_CONTENT_PADDING = 12;
const BOTTOM_SCROLL_PADDING = 120;

export const ScreenScaffold = forwardRef<ScrollView, ScreenScaffoldProps>(
	({ children }, ref) => {
		const insets = useSafeAreaInsets();

		return (
			<ScrollView
				ref={ref}
				className="bg-cream flex-1"
				contentContainerClassName="items-stretch gap-5 px-4 w-full"
				contentContainerStyle={{
					paddingBottom: insets.bottom + BOTTOM_SCROLL_PADDING,
					paddingTop: insets.top + TOP_CONTENT_PADDING,
				}}
				contentInsetAdjustmentBehavior="never"
				showsVerticalScrollIndicator={false}
			>
				{children}
			</ScrollView>
		);
	},
);
