import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { CreateTaskFab } from "@/screens/CreateTaskFab";
import { InboxScreen } from "@/screens/InboxScreen";

export default function InboxRoute() {
	const { itemId, pushEventId } = useLocalSearchParams<{
		itemId?: string;
		pushEventId?: string;
	}>();

	return (
		<View className="flex-1">
			<InboxScreen itemId={itemId} pushEventId={pushEventId} />
			<CreateTaskFab />
		</View>
	);
}
