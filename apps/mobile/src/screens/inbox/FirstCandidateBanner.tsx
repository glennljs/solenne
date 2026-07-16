import { Feather } from "@expo/vector-icons";
import { useMutation } from "convex/react";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { log } from "@/lib/logger";

type FirstCandidateBannerProps = {
	onDismiss: () => void;
};

export const FirstCandidateBanner = ({
	onDismiss,
}: FirstCandidateBannerProps) => {
	const markSeen = useMutation(api.users.markFirstCandidateBannerSeen);

	useEffect(() => {
		const showOnce = async () => {
			try {
				const shouldShow = await markSeen({});
				if (!shouldShow) return;
				trackEvent("inbox_first_candidate_banner_shown");
			} catch (error) {
				log.warn("First candidate banner state update failed", {
					error: error instanceof Error ? error.message : String(error),
				});
			}
		};

		void showOnce();
	}, [markSeen]);

	const handleDismiss = () => {
		onDismiss();
		trackEvent("inbox_first_candidate_banner_dismissed");
	};

	return (
		<View
			className="items-start flex-row gap-3 rounded-lg border px-3 py-3"
			style={{
				backgroundColor: mixColor(solenneColors.sage, 0.1),
				borderColor: mixColor(solenneColors.sage, 0.22),
			}}
		>
			<View className="items-center rounded-full h-7 justify-center w-7 bg-sage-light">
				<Feather name="zap" size={14} color={solenneColors.sageDark} />
			</View>
			<View className="flex-1 gap-[2px]">
				<Text className="text-espresso font-body-bold text-[14px] leading-[20px]">
					Your first extracted item
				</Text>
				<Text className="text-espresso-75 font-body text-[13px] leading-[18px]">
					Solenne suggests; you decide. Nothing lands on your calendar or to-do
					list without your say-so — review and approve below.
				</Text>
			</View>
			<Pressable
				accessibilityLabel="Dismiss"
				accessibilityRole="button"
				className="items-center rounded-full h-7 justify-center w-7"
				onPress={handleDismiss}
			>
				<Feather name="x" size={15} color={solenneColors.espresso50} />
			</Pressable>
		</View>
	);
};
