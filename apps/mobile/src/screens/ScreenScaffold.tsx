import { forwardRef } from "react";
import type { ReactNode } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ScreenScaffoldProps = {
	children: ReactNode;
	respectSafeArea?: boolean;
};

const TOP_CONTENT_PADDING = 12;
const BOTTOM_SCROLL_PADDING = 120;

export const ScreenScaffold = forwardRef<ScrollView, ScreenScaffoldProps>(
	({ children, respectSafeArea = false }, ref) => {
		const insets = useSafeAreaInsets();

		return (
			<ScrollView
				ref={ref}
				className="bg-cream flex-1"
				contentContainerClassName={
					respectSafeArea
						? "items-stretch gap-5 px-4 w-full"
						: "items-stretch gap-5 pb-[120px] px-4 pt-3 w-full"
				}
				contentContainerStyle={
					respectSafeArea
						? {
								paddingBottom: insets.bottom + BOTTOM_SCROLL_PADDING,
								paddingTop: insets.top + TOP_CONTENT_PADDING,
							}
						: undefined
				}
				contentInsetAdjustmentBehavior={respectSafeArea ? "never" : "automatic"}
				showsVerticalScrollIndicator={false}
			>
				{children}
			</ScrollView>
		);
	},
);
