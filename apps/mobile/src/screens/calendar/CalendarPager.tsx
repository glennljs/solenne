import type { ReactNode } from "react";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
	cancelAnimation,
	Easing,
	runOnJS,
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from "react-native-reanimated";

export type CalendarPageOffset = -1 | 0 | 1;

type CalendarPagerProps = {
	onNavigate: (direction: "previous" | "next") => void;
	// Fired at finger release, as soon as the settle target is decided (or null
	// when the release cancels back to center / a new touch catches the settle).
	// Lets the parent update chrome like the header title immediately instead
	// of waiting out the settle animation for the committed navigation.
	onPendingNavigate: (direction: "previous" | "next" | null) => void;
	renderPage: (offset: CalendarPageOffset) => ReactNode;
};

const SETTLE_DURATION_MS = 240;
const FLING_VELOCITY = 600;
// Horizontal distance before the pan claims the gesture; below this, taps and
// the pages' own vertical scrolls win.
const ACTIVATION_DISTANCE = 16;
const VERTICAL_FAIL_DISTANCE = 12;

// Finger-tracking horizontal pager for the calendar, iOS/Google Calendar
// style: the previous/current/next ranges are mounted side by side, the drag
// follows the finger (clamped to one page), and release settles on the
// neighbour by position threshold or fling velocity before committing the
// navigation. The parent remounts the pager (keyed on the visible range) when
// the navigation commits; the recentered page renders the same content the
// settled page was showing, so the reset is invisible.
export const CalendarPager = ({
	onNavigate,
	onPendingNavigate,
	renderPage,
}: CalendarPagerProps) => {
	// The pager is full-bleed, so the window width is correct from the first
	// frame. Seeding it (instead of waiting for onLayout) matters because the
	// parent remounts the pager on every committed navigation — a measurement
	// gap would flash blank frames on each swipe. onLayout stays as a
	// correction for any future non-full-bleed layout.
	const windowWidth = useWindowDimensions().width;
	const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);
	const width = measuredWidth ?? windowWidth;
	const translateX = useSharedValue(0);
	const dragStartX = useSharedValue(0);

	const pan = Gesture.Pan()
		.activeOffsetX([-ACTIVATION_DISTANCE, ACTIVATION_DISTANCE])
		.failOffsetY([-VERTICAL_FAIL_DISTANCE, VERTICAL_FAIL_DISTANCE])
		.onStart(() => {
			cancelAnimation(translateX);
			dragStartX.value = translateX.value;
			// Catching a settling page revokes its pending navigation until the
			// new release decides again.
			runOnJS(onPendingNavigate)(null);
		})
		.onUpdate((event) => {
			const next = dragStartX.value + event.translationX;
			translateX.value = Math.min(width, Math.max(-width, next));
		})
		.onEnd((event) => {
			const position = translateX.value;
			const threshold = width / 3;
			const flungNext = event.velocityX < -FLING_VELOCITY && position < 0;
			const flungPrevious = event.velocityX > FLING_VELOCITY && position > 0;
			let target = 0;
			if (flungNext || position < -threshold) target = -width;
			else if (flungPrevious || position > threshold) target = width;
			// A strong fling back toward center cancels a past-threshold drag.
			if (target === -width && event.velocityX > FLING_VELOCITY) target = 0;
			if (target === width && event.velocityX < -FLING_VELOCITY) target = 0;
			runOnJS(onPendingNavigate)(
				target === 0 ? null : target < 0 ? "next" : "previous",
			);
			translateX.value = withTiming(
				target,
				{ duration: SETTLE_DURATION_MS, easing: Easing.out(Easing.cubic) },
				(finished) => {
					if (finished && target !== 0) {
						runOnJS(onNavigate)(target < 0 ? "next" : "previous");
					}
				},
			);
		});

	const trackStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: translateX.value }],
	}));

	return (
		<View
			style={styles.viewport}
			onLayout={(event) => setMeasuredWidth(event.nativeEvent.layout.width)}
		>
			<GestureDetector gesture={pan}>
				<Animated.View
					style={[
						styles.track,
						{ width: width * 3, marginLeft: -width },
						trackStyle,
					]}
				>
					<View style={{ width }}>{renderPage(-1)}</View>
					<View style={{ width }}>{renderPage(0)}</View>
					<View style={{ width }}>{renderPage(1)}</View>
				</Animated.View>
			</GestureDetector>
		</View>
	);
};

const styles = StyleSheet.create({
	viewport: {
		flex: 1,
		overflow: "hidden",
	},
	track: {
		flex: 1,
		flexDirection: "row",
	},
});
