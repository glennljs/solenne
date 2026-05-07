import { View } from "react-native";

import { CreateTaskFab } from "@/screens/CreateTaskFab";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import { InboxScreen } from "@/screens/InboxScreen";

export default function InboxRoute() {
	return (
		<View className="flex-1">
			<ScreenScaffold>
				<InboxScreen />
			</ScreenScaffold>
			<CreateTaskFab />
		</View>
	);
}
