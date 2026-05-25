import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { CreateTaskFab } from "@/screens/CreateTaskFab";
import { InboxScreen } from "@/screens/InboxScreen";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

export default function InboxRoute() {
	const { itemId, pushEventId } = useLocalSearchParams<{
		itemId?: string;
		pushEventId?: string;
	}>();

	return (
		<View className="flex-1">
			<ScreenScaffold>
				<InboxScreen itemId={itemId} pushEventId={pushEventId} />
			</ScreenScaffold>
			<CreateTaskFab />
		</View>
	);
}
