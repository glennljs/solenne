import { Feather } from "@expo/vector-icons";
import { Pressable, Text } from "react-native";

import { solenneColors } from "@/design/tokens";

import { formatLongDay } from "./calendarUtils";

type EmptyDayStateProps = {
	date: Date;
	onCreate: (date: Date) => void;
};

export const EmptyDayState = ({ date, onCreate }: EmptyDayStateProps) => (
	<Pressable
		accessibilityRole="button"
		accessibilityLabel={`Create item on ${formatLongDay(date)}`}
		onPress={() => onCreate(date)}
		className="flex-row items-center self-start rounded-md gap-2 mt-3 py-1 active:bg-surface-hover"
	>
		<Feather
			name="sun"
			size={16}
			color={solenneColors.espresso50}
			style={{ marginTop: 1 }}
		/>
		<Text className="text-espresso-50 shrink font-body text-[13px] leading-[18px] min-w-0">
			Nothing scheduled. Tap to plan something.
		</Text>
	</Pressable>
);
