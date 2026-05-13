import { Pressable, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

type OnboardingTab = "create" | "join";

interface OnboardingTabSwitcherProps {
	activeTab: OnboardingTab;
	onSwitch: (tab: OnboardingTab) => void;
}

export const OnboardingTabSwitcher = ({
	activeTab,
	onSwitch,
}: OnboardingTabSwitcherProps) => (
	<View
		className="flex-row rounded-lg mb-5 p-1"
		style={{ backgroundColor: solenneColors.oatLight }}
	>
		<TabItem
			label="Create household"
			active={activeTab === "create"}
			onPress={() => onSwitch("create")}
		/>
		<TabItem
			label="Join with invite"
			active={activeTab === "join"}
			onPress={() => onSwitch("join")}
		/>
	</View>
);

const TabItem = ({
	label,
	active,
	onPress,
}: {
	label: string;
	active: boolean;
	onPress: () => void;
}) => (
	<Pressable
		accessibilityRole="tab"
		accessibilityState={{ selected: active }}
		onPress={onPress}
		className="flex-1 rounded-md py-2 px-3 items-center"
		style={active ? { backgroundColor: solenneColors.surface } : undefined}
	>
		<Text
			className="font-body-medium text-[13px] text-center"
			style={{
				color: active ? solenneColors.espresso : solenneColors.espresso50,
			}}
		>
			{label}
		</Text>
	</Pressable>
);
