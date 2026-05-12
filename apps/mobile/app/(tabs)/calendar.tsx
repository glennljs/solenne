import { View } from "react-native";
import { CalendarScreen } from "@/screens/CalendarScreen";
import { CreateTaskFab } from "@/screens/CreateTaskFab";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

export default function CalendarRoute() {
	return (
		<View className="flex-1">
			<ScreenScaffold>
				<CalendarScreen />
			</ScreenScaffold>
			<CreateTaskFab source="calendar" />
		</View>
	);
}
