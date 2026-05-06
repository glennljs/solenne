import { StyleSheet, View } from "react-native";

import { CreateTaskFab } from "@/screens/CreateTaskFab";
import { CalendarScreen } from "@/screens/CalendarScreen";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

export default function CalendarRoute() {
	return (
		<View style={styles.route}>
			<ScreenScaffold>
				<CalendarScreen />
			</ScreenScaffold>
			<CreateTaskFab source="calendar" />
		</View>
	);
}

const styles = StyleSheet.create({
	route: {
		flex: 1
	}
});
