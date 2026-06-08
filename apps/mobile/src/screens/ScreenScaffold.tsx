import type { ReactNode } from "react";
import { forwardRef } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { solenneColors } from "@/design/tokens";

type ScreenScaffoldProps = {
	avoidKeyboard?: boolean;
	children: ReactNode;
	respectSafeArea?: boolean;
};

const TOP_CONTENT_PADDING = 12;
const BOTTOM_SCROLL_PADDING = 120;

// Standard scrollable screen body. When `avoidKeyboard`, the scroll is a
// KeyboardAwareScrollView (react-native-keyboard-controller, via the root
// KeyboardProvider) so the focused field lifts above the keyboard with a small
// margin, identically on iOS and Android; otherwise it's a plain ScrollView.
// Styling is expressed as style objects rather than NativeWind className because the
// keyboard-aware scroll is a third-party component className wouldn't reach.
export const ScreenScaffold = forwardRef<ScrollView, ScreenScaffoldProps>(
	({ avoidKeyboard = false, children, respectSafeArea = false }, ref) => {
		const insets = useSafeAreaInsets();

		const contentContainerStyle = [
			styles.content,
			respectSafeArea
				? {
						paddingTop: insets.top + TOP_CONTENT_PADDING,
						paddingBottom: insets.bottom + BOTTOM_SCROLL_PADDING,
					}
				: {
						paddingTop: TOP_CONTENT_PADDING,
						paddingBottom: BOTTOM_SCROLL_PADDING,
					},
		];
		const contentInsetAdjustmentBehavior = respectSafeArea
			? "never"
			: "automatic";

		if (avoidKeyboard) {
			return (
				<KeyboardAwareScrollView
					bottomOffset={24}
					contentContainerStyle={contentContainerStyle}
					contentInsetAdjustmentBehavior={contentInsetAdjustmentBehavior}
					keyboardShouldPersistTaps="handled"
					showsVerticalScrollIndicator={false}
					style={styles.scroll}
				>
					{children}
				</KeyboardAwareScrollView>
			);
		}

		return (
			<ScrollView
				ref={ref}
				contentContainerStyle={contentContainerStyle}
				contentInsetAdjustmentBehavior={contentInsetAdjustmentBehavior}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
				style={styles.scroll}
			>
				{children}
			</ScrollView>
		);
	},
);

const styles = StyleSheet.create({
	scroll: {
		backgroundColor: solenneColors.cream,
		flex: 1,
	},
	content: {
		alignItems: "stretch",
		gap: 20,
		paddingHorizontal: 16,
		width: "100%",
	},
});
