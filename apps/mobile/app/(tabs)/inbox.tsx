import { StyleSheet, View } from "react-native";

import { CreateTaskFab } from "@/screens/CreateTaskFab";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import { InboxScreen } from "@/screens/InboxScreen";

export default function InboxRoute() {
	return (
		<View style={styles.route}>
			<ScreenScaffold>
				<InboxScreen />
			</ScreenScaffold>
			<CreateTaskFab />
		</View>
	);
}

const styles = StyleSheet.create({
	route: {
		flex: 1
	}
});
