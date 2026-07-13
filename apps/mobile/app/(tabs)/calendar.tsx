import { View } from "react-native";
import { CalendarScreen } from "@/screens/CalendarScreen";
import { CreateTaskFab } from "@/screens/CreateTaskFab";

export default function CalendarRoute() {
	return (
		<View className="flex-1">
			<CalendarScreen />
			<CreateTaskFab source="calendar" />
		</View>
	);
}
