import { Feather } from "@expo/vector-icons";
import { CAPABILITY_SECTIONS } from "@solenne/planning";
import { useState } from "react";
import {
	LayoutAnimation,
	Platform,
	Pressable,
	Text,
	UIManager,
	View,
} from "react-native";

import { solenneColors } from "@/design/tokens";

if (
	Platform.OS === "android" &&
	UIManager.setLayoutAnimationEnabledExperimental
) {
	UIManager.setLayoutAnimationEnabledExperimental(true);
}

// "What can Solenne do?" disclosure — household-flavored capability sections that
// teach the two-mode (ask / capture) model without crowding the empty state.
export const AskCapabilities = () => {
	const [open, setOpen] = useState(false);

	return (
		<View className="w-full">
			<Pressable
				accessibilityRole="button"
				accessibilityState={{ expanded: open }}
				onPress={() => {
					LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
					setOpen((current) => !current);
				}}
				className="flex-row items-center justify-center gap-1.5 py-1"
			>
				<Text className="font-body-medium text-[13px] text-espresso-50">
					What can Solenne do?
				</Text>
				<Feather
					name={open ? "chevron-up" : "chevron-down"}
					size={14}
					color={solenneColors.espresso50}
				/>
			</Pressable>

			{open ? (
				<View className="gap-2.5 pt-2">
					{CAPABILITY_SECTIONS.map((section) => (
						<View key={section.title} className="flex-row gap-2.5">
							<Text className="text-[15px]">{section.emoji}</Text>
							<View className="flex-1">
								<Text className="font-body-bold text-[13px] text-espresso">
									{section.title}
								</Text>
								<Text className="font-body text-[12px] leading-[17px] text-espresso-50">
									{section.detail}
								</Text>
							</View>
						</View>
					))}
				</View>
			) : null}
		</View>
	);
};
