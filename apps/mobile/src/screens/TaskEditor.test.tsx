import type { Id } from "@convex/_generated/dataModel";
import { render, screen } from "@testing-library/react-native";
import { TaskEditor } from "./TaskEditor";
import { createEmptyForm } from "./TaskSession";
import { useTaskEditorState } from "./useTaskEditorState";

jest.mock("./useTaskEditorState", () => ({
	useTaskEditorState: jest.fn(),
}));

jest.mock("@/design/primitives", () => {
	const { Pressable, Text, TextInput } = require("react-native");
	return {
		Button: ({
			children,
			disabled,
			onPress,
		}: {
			children: string;
			disabled?: boolean;
			onPress?: () => void;
		}) => (
			<Pressable disabled={disabled} onPress={onPress}>
				<Text>{children}</Text>
			</Pressable>
		),
		Input: (props: Record<string, unknown>) => <TextInput {...props} />,
		Textarea: (props: Record<string, unknown>) => <TextInput {...props} />,
	};
});

jest.mock("@expo/vector-icons", () => ({
	Feather: ({ name }: { name: string }) => {
		const { Text } = require("react-native");
		return <Text>{name}</Text>;
	},
}));

const noop = jest.fn();
const mockUseTaskEditorState = useTaskEditorState as jest.Mock;

const baseEditorState = () => ({
	form: { ...createEmptyForm(), title: "Pack snacks" },
	hasChanges: false,
	isSaving: false,
	error: null,
	saveMessage: null,
	showFlagForm: false,
	flagCategory: null,
	flagComment: "",
	captureText: "",
	isParsing: false,
	parseResult: null,
	drafts: [],
	appliedDraft: null,
	createdIndices: new Set<number>(),
	isEditingDraft: false,
	listView: false,
	captureDisabled: false,
	setCaptureText: noop,
	handleParse: noop,
	handleEditDraft: noop,
	handleBackToDrafts: noop,
	handleAddAll: noop,
	setError: noop,
	setShowFlagForm: noop,
	updateField: noop,
	handleTimingModeChange: noop,
	handleAllDayChange: noop,
	handleSave: noop,
	handleApproveCandidate: noop,
	handleDismissCandidate: noop,
	handleFlagCategoryChange: noop,
	handleFlagCommentChange: noop,
	handleFlagCandidate: noop,
	handleDismissItem: noop,
	handleStatusChange: noop,
	handleViewFullEmail: noop,
});

describe("TaskEditor", () => {
	beforeEach(() => {
		mockUseTaskEditorState.mockReset();
		mockUseTaskEditorState.mockReturnValue(baseEditorState());
	});

	test("shows the assignee picker for one active member when editing an item", () => {
		const userId = "user-solo" as Id<"users">;
		render(
			<TaskEditor
				request={{
					mode: "item",
					source: "inbox",
					itemId: "item-1" as Id<"items">,
					requestId: 1,
				}}
				onClose={noop}
				initialForm={createEmptyForm()}
				household={{
					_id: "household-1" as Id<"households">,
					_creationTime: 1,
					name: "Home",
					timezone: "Asia/Singapore",
					createdBy: userId,
					createdAt: 1,
					updatedAt: 1,
				}}
				members={[
					{
						member: {
							_id: "member-1" as Id<"householdMembers">,
							_creationTime: 1,
							householdId: "household-1" as Id<"households">,
							userId,
							role: "owner",
							status: "active",
							createdAt: 1,
							joinedAt: 1,
						},
						user: { _id: userId, email: undefined, name: "Jordan Lee" },
					},
				]}
				itemDetail={null}
			/>,
		);

		expect(screen.getByText("Assignee")).toBeTruthy();
		expect(screen.getByText("Unassigned")).toBeTruthy();
		expect(screen.getByText("Jordan")).toBeTruthy();
	});
});
