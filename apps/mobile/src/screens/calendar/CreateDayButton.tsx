import { Feather } from "@expo/vector-icons";
import { Pressable } from "react-native";

import { solenneColors } from "@/design/tokens";

import { formatLongDay } from "./calendarUtils";

type CreateDayButtonProps = {
	date: Date;
	onCreate: (date: Date) => void;
};

export const CreateDayButton = ({ date, onCreate }: CreateDayButtonProps) => (
	<Pressable
		accessibilityRole="button"
		accessibilityLabel={`Create item on ${formatLongDay(date)}`}
		onPress={() => onCreate(date)}
		className="items-center bg-sage active:bg-sage-dark rounded-full h-8 w-8 justify-center"
	>
		<Feather name="plus" size={14} color={solenneColors.surface} />
	</Pressable>
);
