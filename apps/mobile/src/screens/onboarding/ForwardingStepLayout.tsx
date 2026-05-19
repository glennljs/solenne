import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

interface ForwardingStepLayoutProps {
	onBack?: () => void;
	iconName: React.ComponentProps<typeof Ionicons>["name"];
	title: string;
	subtitle: string;
	children: ReactNode;
}

export const ForwardingStepLayout = ({
	onBack,
	iconName,
	title,
	subtitle,
	children,
}: ForwardingStepLayoutProps) => (
	<View>
		{onBack ? (
			<View className="flex-row items-center justify-between">
				<Pressable
					accessibilityRole="button"
					onPress={onBack}
					className="flex-row items-center gap-1.5"
				>
					<Ionicons
						name="arrow-back"
						size={16}
						color={solenneColors.espresso50}
					/>
					<Text className="font-body text-[13px] text-espresso-50">Back</Text>
				</Pressable>
				<View className="flex-row items-center gap-2">
					<View
						className="h-2 w-2 rounded-full"
						style={{ backgroundColor: solenneColors.sage }}
					/>
					<View
						className="h-2 w-2 rounded-full"
						style={{ backgroundColor: solenneColors.sage }}
					/>
					<Text className="font-body text-[11px] text-espresso-50 ml-1">
						Email setup
					</Text>
				</View>
			</View>
		) : null}

		<View className="flex-row items-center gap-3 mb-6 pt-4">
			<View
				className="h-10 w-10 rounded-xl items-center justify-center"
				style={{ backgroundColor: solenneColors.sageLight }}
			>
				<Ionicons name={iconName} size={20} color={solenneColors.sageDark} />
			</View>
			<View className="flex-1">
				<Text className="font-display text-[20px] leading-[26px] text-espresso">
					{title}
				</Text>
				<Text className="font-body text-[13px] text-espresso-50 mt-0.5">
					{subtitle}
				</Text>
			</View>
		</View>

		{children}
	</View>
);
