import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	Dimensions,
	FlatList,
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	Pressable,
	Text,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fontFamilies } from "@/design/fonts";
import { Button } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";

type IntroStep = {
	icon: ComponentProps<typeof Feather>["name"];
	eyebrow: string;
	title: string;
	body: string;
};

const STEPS: IntroStep[] = [
	{
		icon: "mail",
		eyebrow: "Welcome to Solenne",
		title: "Your emails,\nsorted for you.",
		body: "Forward permission slips, fee notices, and event invites — Solenne pulls out the deadlines, events, and to-dos so nothing slips through.",
	},
	{
		icon: "check-circle",
		eyebrow: "You're in control",
		title: "Review before\nanything sticks.",
		body: "Solenne surfaces what it finds as suggestions. Tap to approve what's real and skip the rest — nothing lands on your calendar or to-do list without your say-so.",
	},
];

type IntroCarouselProps = {
	onFinish: () => void;
};

export const IntroCarousel = ({ onFinish }: IntroCarouselProps) => {
	const insets = useSafeAreaInsets();
	const [index, setIndex] = useState(0);
	const listRef = useRef<FlatList<IntroStep>>(null);
	const width = Dimensions.get("window").width;

	useEffect(() => {
		trackEvent("mobile_intro_started");
		trackEvent("mobile_intro_step_viewed", { stepIndex: 0 });
	}, []);

	const handleScroll = useCallback(
		(event: NativeSyntheticEvent<NativeScrollEvent>) => {
			const next = Math.round(event.nativeEvent.contentOffset.x / width);
			if (next !== index && next >= 0 && next < STEPS.length) {
				setIndex(next);
				trackEvent("mobile_intro_step_viewed", { stepIndex: next });
			}
		},
		[index, width],
	);

	const handleContinue = () => {
		if (index >= STEPS.length - 1) {
			trackEvent("mobile_intro_completed", { atStepIndex: index });
			onFinish();
			return;
		}
		const nextIndex = index + 1;
		listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
		setIndex(nextIndex);
	};

	const isLast = index === STEPS.length - 1;

	const handleSkip = () => {
		trackEvent("mobile_intro_skipped", { atStepIndex: index });
		if (!isLast) {
			const lastIndex = STEPS.length - 1;
			listRef.current?.scrollToIndex({ index: lastIndex, animated: true });
			setIndex(lastIndex);
			trackEvent("mobile_intro_step_viewed", { stepIndex: lastIndex });
			return;
		}
		onFinish();
	};

	return (
		<View
			className="bg-cream flex-1"
			style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
		>
			<View className="flex-row items-center justify-end px-4 py-3">
				{!isLast ? (
					<Pressable
						accessibilityLabel="Skip intro"
						accessibilityRole="button"
						hitSlop={12}
						onPress={handleSkip}
					>
						<Text className="text-espresso-50 font-body-medium text-[14px] leading-[20px]">
							Skip
						</Text>
					</Pressable>
				) : (
					<View style={{ height: 20 }} />
				)}
			</View>

			<FlatList
				ref={listRef}
				data={STEPS}
				horizontal
				pagingEnabled
				showsHorizontalScrollIndicator={false}
				keyExtractor={(item) => item.title}
				onScroll={handleScroll}
				scrollEventThrottle={32}
				renderItem={({ item }) => (
					<View className="items-stretch justify-center px-6" style={{ width }}>
						<View
							className="items-center justify-center rounded-full self-start"
							style={{
								backgroundColor: mixColor(solenneColors.sage, 0.14),
								height: 64,
								width: 64,
							}}
						>
							<Feather
								name={item.icon}
								size={28}
								color={solenneColors.sageDark}
							/>
						</View>
						<Text className="text-sage-dark font-mono-medium text-[11px] tracking-[1.6px] uppercase mt-8">
							{item.eyebrow}
						</Text>
						<Text
							style={{
								color: solenneColors.espresso,
								fontFamily: fontFamilies.displayBold,
								fontSize: 34,
								letterSpacing: -0.6,
								lineHeight: 40,
								marginTop: 8,
							}}
						>
							{item.title}
						</Text>
						<Text className="text-espresso-75 font-body text-[16px] leading-[24px] mt-4">
							{item.body}
						</Text>
					</View>
				)}
			/>

			<View className="px-6 pt-4 pb-2 gap-5">
				<View className="flex-row gap-2 self-center">
					{STEPS.map((step, i) => (
						<View
							key={step.title}
							style={{
								backgroundColor:
									i === index
										? solenneColors.sage
										: mixColor(solenneColors.espresso, 0.16),
								borderRadius: 999,
								height: 6,
								width: i === index ? 20 : 6,
							}}
						/>
					))}
				</View>
				<Button onPress={handleContinue} size="lg">
					{isLast ? "Get started" : "Continue"}
				</Button>
			</View>
		</View>
	);
};
