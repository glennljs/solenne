import { View } from "react-native";

import { CreateTaskFab } from "@/screens/CreateTaskFab";
import { InboxScreen } from "@/screens/InboxScreen";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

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
