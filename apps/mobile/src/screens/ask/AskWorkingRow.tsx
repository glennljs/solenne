import { ASK_WORKING_STATEMENTS } from "@solenne/planning";
import { useEffect, useRef, useState } from "react";
import { Animated, View } from "react-native";

import { solenneColors } from "@/design/tokens";

const ROTATE_INTERVAL_MS = 2600;

// In-transcript "Solenne is working" cue. Deliberately bubble-less and inline
// (like ChatGPT/Claude): a pulsing dot + a single line swapped on a short
// interval. v1's stand-in for token streaming.
export const AskWorkingRow = () => {
	const [index, setIndex] = useState(0);
	const opacity = useRef(new Animated.Value(0.4)).current;

	useEffect(() => {
		const timer = setInterval(() => {
			setIndex((current) => (current + 1) % ASK_WORKING_STATEMENTS.length);
		}, ROTATE_INTERVAL_MS);
		return () => clearInterval(timer);
	}, []);

	useEffect(() => {
		const loop = Animated.loop(
			Animated.sequence([
				Animated.timing(opacity, {
					toValue: 1,
					duration: 700,
					useNativeDriver: true,
				}),
				Animated.timing(opacity, {
					toValue: 0.4,
					duration: 700,
					useNativeDriver: true,
				}),
			]),
		);
		loop.start();
		return () => loop.stop();
	}, [opacity]);

	const statement = ASK_WORKING_STATEMENTS[index] ?? ASK_WORKING_STATEMENTS[0];

	return (
		<View
			accessibilityRole="text"
			accessibilityLabel={statement}
			className="flex-row items-center gap-2 px-1 py-1"
		>
			<Animated.View
				style={{
					opacity,
					height: 6,
					width: 6,
					borderRadius: 3,
					backgroundColor: solenneColors.sage,
				}}
			/>
			<Animated.Text
				style={{ opacity }}
				className="font-body-medium text-[14px] text-espresso-50"
			>
				{statement}
			</Animated.Text>
		</View>
	);
};
