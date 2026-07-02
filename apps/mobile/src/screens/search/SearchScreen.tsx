import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	ScrollView,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { api } from "@/convex/api";
import { Input } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { InboxItemRow } from "@/screens/inbox/InboxItemRow";
import {
	formatCompletedLabel,
	formatRelativeDay,
	type InboxItem,
	isTypeBadgeItemType,
} from "@/screens/inbox/inboxUtils";
import { RowMeta } from "@/screens/inbox/RowMeta";
import { useTaskNavigator } from "@/screens/useTaskNavigator";

type SearchResultRow = FunctionReturnType<
	typeof api.items.searchByTitle
>[number];

const toInboxItem = (item: SearchResultRow): InboxItem => ({
	...item,
	type: isTypeBadgeItemType(item.type) ? item.type : "other",
});

const resultMeta = (item: InboxItem) => {
	if (item.status === "done") {
		return (
			<RowMeta
				icon="check-circle"
				label={formatCompletedLabel(item.completedAt)}
			/>
		);
	}
	const dateAt = item.dueAt ?? item.startAt;
	return (
		<RowMeta
			icon="calendar"
			label={dateAt ? formatRelativeDay(dateAt) : "No date"}
		/>
	);
};

export const SearchScreen = () => {
	const router = useRouter();
	const { openItemTask } = useTaskNavigator();
	const household = useQuery(api.households.getCurrentHousehold);
	const [searchText, setSearchText] = useState("");
	const debouncedText = useDebouncedValue(searchText.trim());
	const results = useQuery(
		api.items.searchByTitle,
		household && debouncedText
			? { householdId: household._id, text: debouncedText }
			: "skip",
	);

	const items = (results ?? []).map(toInboxItem);
	const isSearching = debouncedText.length > 0;
	const isLoadingResults = isSearching && results === undefined;

	return (
		<SafeAreaView className="bg-cream flex-1">
			<View className="flex-1 gap-4 px-5 pt-3">
				<View className="flex-row items-center gap-3">
					<View className="flex-1">
						<Input
							autoFocus
							value={searchText}
							onChangeText={setSearchText}
							placeholder="Search items"
							accessibilityLabel="Search items"
							returnKeyType="search"
							autoCorrect={false}
						/>
					</View>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Close search"
						hitSlop={8}
						onPress={() => router.back()}
					>
						<Text className="text-sage-dark font-body-medium text-[15px]">
							Cancel
						</Text>
					</Pressable>
				</View>

				{isLoadingResults ? (
					<View className="items-center py-8">
						<ActivityIndicator color={solenneColors.sageDark} />
					</View>
				) : isSearching && items.length === 0 ? (
					<Text className="text-espresso-50 font-body px-1 text-[14px] leading-[20px]">
						No items match "{debouncedText}".
					</Text>
				) : (
					<ScrollView
						keyboardShouldPersistTaps="handled"
						contentContainerClassName="pb-8"
					>
						{items.map((item) => (
							<InboxItemRow
								key={item._id}
								item={item}
								hideAssignee
								meta={resultMeta(item)}
								onOpen={(itemId) => openItemTask(itemId, { source: "inbox" })}
							/>
						))}
					</ScrollView>
				)}
			</View>
		</SafeAreaView>
	);
};
