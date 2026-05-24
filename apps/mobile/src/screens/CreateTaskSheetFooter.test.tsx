import type { Id } from "@convex/_generated/dataModel";
import { render, screen } from "@testing-library/react-native";
import type React from "react";
import { CreateTaskSheetFooter } from "./CreateTaskSheetFooter";
import type { CreateTaskSheetRequest } from "./CreateTaskSheetSession";

jest.mock("@/design/primitives", () => {
	const { Pressable, Text, TextInput } = require("react-native");
	return {
		Button: ({
			children,
			onPress,
			disabled,
		}: {
			children: React.ReactNode;
			onPress?: () => void;
			disabled?: boolean;
		}) => (
			<Pressable disabled={disabled} onPress={onPress}>
				<Text>{children}</Text>
			</Pressable>
		),
		Textarea: ({
			value,
			onChangeText,
			placeholder,
		}: {
			value: string;
			onChangeText: (value: string) => void;
			placeholder?: string;
		}) => (
			<TextInput
				value={value}
				onChangeText={onChangeText}
				placeholder={placeholder}
			/>
		),
	};
});

const itemRequest: CreateTaskSheetRequest = {
	mode: "item",
	source: "inbox",
	itemId: "item1" as Id<"items">,
	requestId: 1,
};

const renderFooter = (status?: string) =>
	render(
		<CreateTaskSheetFooter
			request={itemRequest}
			household={null}
			status={status}
			hasChanges={false}
			showFlagForm={false}
			flagCategory={null}
			flagComment=""
			isEditing
			isCandidate={false}
			isSaving={false}
			onSave={jest.fn()}
			onApproveCandidate={jest.fn()}
			onDismissCandidate={jest.fn()}
			onFlagCategoryChange={jest.fn()}
			onFlagCommentChange={jest.fn()}
			onShowFlagFormChange={jest.fn()}
			onFlagCandidate={jest.fn()}
			onDismissItem={jest.fn()}
			onMarkDone={jest.fn()}
			onReopen={jest.fn()}
		/>,
	);

describe("CreateTaskSheetFooter", () => {
	test("does not offer a move-to-waiting action for open items", () => {
		renderFooter("active");

		expect(screen.getByText("Mark done")).toBeTruthy();
		expect(screen.queryByText("Move to waiting")).toBeNull();
	});

	test("offers reopen only for done items", () => {
		renderFooter("done");

		expect(screen.getByText("Reopen")).toBeTruthy();
		expect(screen.queryByText("Move to waiting")).toBeNull();
	});
});
