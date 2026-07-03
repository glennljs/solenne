import { Feather } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

import { SettingsGroup } from "./SettingsGroup";
import { SettingsSubScreen } from "./SettingsSubScreen";

type TutorialStep = {
	title: string;
	body: string;
};

const STEPS: TutorialStep[] = [
	{
		title: "Touch and hold the Home Screen",
		body: "Press an empty spot on your iPhone Home Screen until the apps start to jiggle.",
	},
	{
		title: "Tap the Edit button",
		body: "Tap “Edit” in the top-left corner, then choose “Add Widget”.",
	},
	{
		title: "Search for Solenne",
		body: "Type “Solenne” in the widget search field and select it from the list.",
	},
	{
		title: "Pick the Today widget",
		body: "Swipe to choose a small or medium size, then tap “Add Widget”.",
	},
	{
		title: "Place it and tap Done",
		body: "Drag the widget where you want it, then tap “Done” to finish.",
	},
];

export const WidgetTutorialScreen = () => (
	<SettingsSubScreen>
		<View className="gap-1 px-1">
			<Text className="text-espresso font-body-bold text-[17px] leading-[22px]">
				Add the Today widget
			</Text>
			<Text className="text-espresso-50 font-body text-[13px] leading-[19px]">
				Keep your household’s day one glance away — today’s events, what’s due,
				and your inbox count, right on your Home Screen.
			</Text>
		</View>

		<View className="gap-3">
			{STEPS.map((step, index) => (
				<View
					key={step.title}
					className="flex-row items-start gap-3 rounded-xl border px-4 py-4"
					style={{
						backgroundColor: solenneColors.surface,
						borderColor: solenneColors.oat,
					}}
				>
					<View
						className="items-center justify-center rounded-full h-7 w-7"
						style={{ backgroundColor: mixColor(solenneColors.sage, 0.16) }}
					>
						<Text className="text-sage-dark font-body-bold text-[13px] leading-[16px]">
							{index + 1}
						</Text>
					</View>
					<View className="flex-1 gap-[3px]">
						<Text className="text-espresso font-body-bold text-[15px] leading-[20px]">
							{step.title}
						</Text>
						<Text className="text-espresso-50 font-body text-[13px] leading-[19px]">
							{step.body}
						</Text>
					</View>
				</View>
			))}
		</View>

		<SettingsGroup footer="Widgets are available on iPhone with iOS 16 or later. On the lock screen, item titles stay hidden until you unlock.">
			<View className="flex-row items-start gap-3 px-3 py-3">
				<Feather name="info" size={16} color={solenneColors.espresso50} />
				<Text className="text-espresso-50 font-body flex-1 text-[13px] leading-[19px]">
					The widget refreshes whenever you open Solenne, and rolls over to the
					new day automatically at midnight.
				</Text>
			</View>
		</SettingsGroup>
	</SettingsSubScreen>
);
