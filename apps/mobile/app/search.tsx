import {
	initialWindowMetrics,
	SafeAreaProvider,
} from "react-native-safe-area-context";

import { SearchScreen } from "@/screens/search/SearchScreen";

// Full-screen item search. Like Ask and Task, it presents in its own native
// view controller (fullScreenModal), so it carries a modal-local
// SafeAreaProvider for correct insets.
export default function SearchRoute() {
	return (
		<SafeAreaProvider initialMetrics={initialWindowMetrics}>
			<SearchScreen />
		</SafeAreaProvider>
	);
}
