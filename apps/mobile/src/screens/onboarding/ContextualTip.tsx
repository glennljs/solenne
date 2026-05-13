import { Feather } from "@expo/vector-icons";
import { useMutation } from "convex/react";
import type { ComponentProps } from "react";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";

export type MobileTipKey = "approve" | "calendar";

const ANALYTICS_KEY: Record<MobileTipKey, "approve" | "calendar"> = {
	approve: "approve",
	calendar: "calendar",
};

type ContextualTipProps = {
	tip: MobileTipKey;
	icon: ComponentProps<typeof Feather>["name"];
	title: string;
	body: string;
	visible: boolean;
};

export const ContextualTip = ({
	tip,
	icon,
	title,
	body,
	visible,
}: ContextualTipProps) => {
	const markSeen = useMutation(api.users.markMobileTipSeen);
	const [isLocallyDismissed, setIsLocallyDismissed] = useState(false);
	const hasTrackedRef = useRef(false);

	useEffect(() => {
		if (!visible || hasTrackedRef.current) return;
		hasTrackedRef.current = true;
		trackEvent("mobile_tip_shown", { tip: ANALYTICS_KEY[tip] });
	}, [tip, visible]);

	if (!visible || isLocallyDismissed) return null;

	const handleDismiss = () => {
		setIsLocallyDismissed(true);
		trackEvent("mobile_tip_dismissed", { tip: ANALYTICS_KEY[tip] });
		void markSeen({ tip });
	};

	return (
		<View
			className="items-start flex-row gap-3 rounded-lg border px-3 py-3"
			style={{
				backgroundColor: mixColor(solenneColors.sage, 0.08),
				borderColor: mixColor(solenneColors.sage, 0.2),
			}}
		>
			<View
				className="items-center rounded-full h-7 justify-center w-7"
				style={{ backgroundColor: mixColor(solenneColors.sage, 0.18) }}
			>
				<Feather name={icon} size={14} color={solenneColors.sageDark} />
			</View>
			<View className="flex-1 gap-[2px]">
				<Text className="text-espresso font-body-bold text-[13px] leading-[18px]">
					{title}
				</Text>
				<Text className="text-espresso-75 font-body text-[12px] leading-[17px]">
					{body}
				</Text>
			</View>
			<Pressable
				accessibilityLabel="Dismiss tip"
				accessibilityRole="button"
				hitSlop={8}
				className="items-center rounded-full h-7 justify-center w-7"
				onPress={handleDismiss}
			>
				<Feather name="x" size={14} color={solenneColors.espresso50} />
			</Pressable>
		</View>
	);
};
