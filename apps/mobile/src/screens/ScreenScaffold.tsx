import type { ReactNode } from "react";
import { forwardRef } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { solenneColors } from "@/design/tokens";

type ScreenScaffoldProps = {
	avoidKeyboard?: boolean;
	children: ReactNode;
	header?: ReactNode;
	respectSafeArea?: boolean;
};

const TOP_CONTENT_PADDING = 12;
const BOTTOM_SCROLL_PADDING = 120;
const HEADER_BOTTOM_PADDING = 8;

// Fixed (non-scrolling) header band identical to ScreenScaffold's header
// slot; exported for screens that manage their own body instead of the
// scaffold's scroll (e.g. the calendar's horizontal pager).
export const ScreenFixedHeader = ({ children }: { children: ReactNode }) => {
	const insets = useSafeAreaInsets();
	return (
		<View
			style={[styles.header, { paddingTop: insets.top + TOP_CONTENT_PADDING }]}
		>
			{children}
		</View>
	);
};

// Standard scrollable screen body. When `avoidKeyboard`, the scroll is a
// KeyboardAwareScrollView (react-native-keyboard-controller, via the root
// KeyboardProvider) so the focused field lifts above the keyboard with a small
// margin, identically on iOS and Android; otherwise it's a plain ScrollView.
// When `header` is provided it renders in a fixed (non-scrolling) band above
// the scroll and owns the top safe-area inset, so only the body content scrolls.
// Styling is expressed as style objects rather than NativeWind className because the
// keyboard-aware scroll is a third-party component className wouldn't reach.
export const ScreenScaffold = forwardRef<ScrollView, ScreenScaffoldProps>(
	(
		{ avoidKeyboard = false, children, header, respectSafeArea = false },
		ref,
	) => {
		const insets = useSafeAreaInsets();
		const hasHeader = header !== undefined && header !== null;

		// With a fixed header the scroll no longer touches the top edge, so the
		// header takes the top inset and the content keeps only its base padding.
		const contentContainerStyle = [
			styles.content,
			{
				paddingTop:
					respectSafeArea && !hasHeader
						? insets.top + TOP_CONTENT_PADDING
						: TOP_CONTENT_PADDING,
				paddingBottom: respectSafeArea
					? insets.bottom + BOTTOM_SCROLL_PADDING
					: BOTTOM_SCROLL_PADDING,
			},
		];
		const contentInsetAdjustmentBehavior = respectSafeArea
			? "never"
			: "automatic";

		const scroll = avoidKeyboard ? (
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
		) : (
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

		if (!hasHeader) {
			return scroll;
		}

		return (
			<View style={styles.container}>
				<ScreenFixedHeader>{header}</ScreenFixedHeader>
				{scroll}
			</View>
		);
	},
);

const styles = StyleSheet.create({
	container: {
		backgroundColor: solenneColors.cream,
		flex: 1,
	},
	header: {
		backgroundColor: solenneColors.cream,
		paddingBottom: HEADER_BOTTOM_PADDING,
		paddingHorizontal: 16,
	},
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
