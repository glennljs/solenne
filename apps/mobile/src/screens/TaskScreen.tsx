import { Feather } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import {
	SafeAreaView,
	useSafeAreaInsets,
} from "react-native-safe-area-context";

import { api } from "@/convex/api";
import { solenneColors } from "@/design/tokens";
import { TaskEditor } from "./TaskEditor";
import {
	createEmptyForm,
	createFormFromCandidate,
	createFormFromDraft,
	createFormFromItem,
	createFormFromQuickCreateDraft,
	type TaskRequest,
} from "./TaskSession";

type TaskScreenProps = {
	request: TaskRequest;
};

// Full-screen route body for the task editor (previously a bottom sheet): a header
// with a close button over a scrollable form. The form uses KeyboardAwareScrollView
// (react-native-keyboard-controller, enabled by the root KeyboardProvider) so the
// whole focused field — including the multiline Notes box — clears the keyboard with
// a bottomOffset margin, identically on iOS and Android. RN's built-in
// automaticallyAdjustKeyboardInsets only keeps the caret line visible, which left
// multiline fields half-covered. Queries + initial-form derivation are unchanged, so
// every mode (create / item / candidate / draftEdit) behaves identically.
export const TaskScreen = ({ request }: TaskScreenProps) => {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const onClose = () => router.back();

	const household = useQuery(api.households.getCurrentHousehold);
	const item = useQuery(
		api.items.getById,
		request.mode === "item" ? { itemId: request.itemId } : "skip",
	);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);

	const isEditing = request.mode === "item" || request.mode === "candidate";
	const isCandidate = request.mode === "candidate";
	const isDraftEdit = request.mode === "draftEdit";
	const isItemLoading = request.mode === "item" && item === undefined;
	const itemMissingError =
		request.mode === "item" && item === null
			? "This item is no longer available."
			: null;
	const initialForm =
		request.mode === "create"
			? createFormFromDraft(request.initialValues)
			: request.mode === "draftEdit"
				? createFormFromQuickCreateDraft(request.draft)
				: request.mode === "candidate"
					? createFormFromCandidate(request.candidate)
					: item
						? createFormFromItem(item)
						: createEmptyForm();
	const title =
		isCandidate || isDraftEdit
			? "Review item"
			: isEditing
				? "Edit item"
				: "New item";

	return (
		<SafeAreaView className="flex-1 bg-cream" edges={["top", "bottom"]}>
			<View className="flex-row items-center border-b border-oat px-2 py-2">
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Close"
					hitSlop={8}
					onPress={onClose}
					className="h-10 w-10 items-center justify-center"
				>
					<Feather name="x" size={22} color={solenneColors.espresso} />
				</Pressable>
				<Text className="ml-1 font-display text-[17px] text-espresso">
					{title}
				</Text>
			</View>

			<KeyboardAwareScrollView
				style={{ flex: 1 }}
				keyboardShouldPersistTaps="handled"
				keyboardDismissMode="interactive"
				bottomOffset={24}
				contentContainerStyle={{
					paddingHorizontal: 20,
					paddingTop: 16,
					paddingBottom: insets.bottom + 24,
					gap: 16,
				}}
			>
				{isItemLoading ? (
					<Text className="text-espresso-50 font-body-medium text-[13px] leading-[18px]">
						Loading item...
					</Text>
				) : itemMissingError ? (
					<Text className="text-[#a14545] font-body text-[13px] leading-[18px]">
						{itemMissingError}
					</Text>
				) : (
					<TaskEditor
						request={request}
						onClose={onClose}
						initialForm={initialForm}
						household={household}
						members={members}
						itemDetail={request.mode === "item" ? item : null}
					/>
				)}
			</KeyboardAwareScrollView>
		</SafeAreaView>
	);
};
