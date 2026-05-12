import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

interface SetupChooserProps {
	onChooseSimple: () => void;
	onChooseAdvanced: () => void;
}

export const SetupChooser = ({
	onChooseSimple,
	onChooseAdvanced,
}: SetupChooserProps) => (
	<View className="pt-4">
		<View className="mb-8 items-center">
			<Text className="font-display text-[26px] leading-[32px] text-espresso text-center mb-2">
				Choose how email reaches Solenne
			</Text>
			<Text className="font-body text-[15px] leading-[22px] text-espresso-50 text-center max-w-[320px]">
				You can start simple and upgrade later, or set up automatic forwarding
				now.
			</Text>
		</View>

		<View className="gap-4">
			<OptionCard
				badge="Recommended to start"
				iconName="mail-outline"
				title="Forward emails yourself"
				description="Best if you want the simplest setup right now. When a school email arrives, forward it to Solenne."
				features={[
					{
						icon: "time-outline",
						text: "Start in under a minute",
						muted: false,
					},
					{
						icon: "checkmark-circle-outline",
						text: "No Gmail settings needed",
						muted: false,
					},
					{
						icon: "repeat-outline",
						text: "Manual — you forward each time",
						muted: true,
					},
				]}
				actionLabel="Use simple forwarding"
				onPress={onChooseSimple}
			/>

			<OptionCard
				iconName="flash-outline"
				title="Automate with Gmail filters"
				description="Best if you want school emails to flow into Solenne automatically. More setup, less manual work later."
				features={[
					{ icon: "time-outline", text: "Takes about 5 minutes", muted: true },
					{
						icon: "flash-outline",
						text: "Mostly automatic after setup",
						muted: true,
					},
					{
						icon: "mail-outline",
						text: "Requires Gmail settings access",
						muted: true,
					},
				]}
				actionLabel="Set up automation"
				onPress={onChooseAdvanced}
			/>
		</View>

		<Text className="font-body text-[13px] text-espresso-50 text-center mt-6">
			You can switch between these options anytime in Settings.
		</Text>
	</View>
);

interface OptionCardProps {
	badge?: string;
	iconName: React.ComponentProps<typeof Ionicons>["name"];
	title: string;
	description: string;
	features: {
		icon: React.ComponentProps<typeof Ionicons>["name"];
		text: string;
		muted: boolean;
	}[];
	actionLabel: string;
	onPress: () => void;
}

const OptionCard = ({
	badge,
	iconName,
	title,
	description,
	features,
	actionLabel,
	onPress,
}: OptionCardProps) => (
	<Pressable
		accessibilityRole="button"
		onPress={onPress}
		className="rounded-xl border-2 p-5"
		style={{
			borderColor: solenneColors.oat,
			backgroundColor: solenneColors.surface,
		}}
	>
		{badge ? (
			<View
				className="self-start rounded-full px-3 py-1 mb-4"
				style={{ backgroundColor: solenneColors.sage }}
			>
				<Text className="font-body-medium text-[11px] text-white">{badge}</Text>
			</View>
		) : null}

		<View
			className="h-11 w-11 rounded-xl items-center justify-center mb-4"
			style={{ backgroundColor: solenneColors.sageLight }}
		>
			<Ionicons name={iconName} size={20} color={solenneColors.sageDark} />
		</View>

		<Text className="font-display text-[17px] leading-[22px] text-espresso mb-1.5">
			{title}
		</Text>
		<Text className="font-body text-[13px] leading-[20px] text-espresso-50 mb-5">
			{description}
		</Text>

		<View className="gap-2.5 mb-5">
			{features.map((feature) => (
				<View key={feature.text} className="flex-row items-center gap-2.5">
					<Ionicons
						name={feature.icon}
						size={16}
						color={
							feature.muted ? solenneColors.espresso50 : solenneColors.sage
						}
					/>
					<Text
						className="font-body text-[13px]"
						style={{
							color: feature.muted
								? solenneColors.espresso50
								: solenneColors.espresso,
						}}
					>
						{feature.text}
					</Text>
				</View>
			))}
		</View>

		<View className="flex-row items-center gap-2">
			<Text
				className="font-body-medium text-[13px]"
				style={{ color: solenneColors.sage }}
			>
				{actionLabel}
			</Text>
			<Ionicons name="arrow-forward" size={14} color={solenneColors.sage} />
		</View>
	</Pressable>
);
