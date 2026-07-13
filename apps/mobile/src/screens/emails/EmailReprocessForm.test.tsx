import { fireEvent, render, screen } from "@testing-library/react-native";
import type React from "react";

import { EmailReprocessForm } from "./EmailReprocessForm";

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
			maxLength,
		}: {
			value: string;
			onChangeText: (value: string) => void;
			placeholder?: string;
			maxLength?: number;
		}) => (
			<TextInput
				value={value}
				onChangeText={onChangeText}
				placeholder={placeholder}
				maxLength={maxLength}
			/>
		),
	};
});

const baseProps = {
	guidance: "",
	submitting: false,
	onGuidanceChange: jest.fn(),
	onSubmit: jest.fn(),
	onCancel: jest.fn(),
};

describe("EmailReprocessForm", () => {
	test("renders the optional guidance field with a 500-character limit and counter", () => {
		render(<EmailReprocessForm {...baseProps} guidance="Permission slip" />);

		const textarea = screen.getByPlaceholderText(
			"There's a permission slip due Friday.",
		);
		expect(textarea.props.maxLength).toBe(500);
		expect(screen.getByText("15/500")).toBeTruthy();
	});

	test("submits and cancels through the action buttons", () => {
		const onSubmit = jest.fn();
		const onCancel = jest.fn();
		render(
			<EmailReprocessForm
				{...baseProps}
				onSubmit={onSubmit}
				onCancel={onCancel}
			/>,
		);

		fireEvent.press(screen.getByText("Reprocess"));
		expect(onSubmit).toHaveBeenCalledTimes(1);

		fireEvent.press(screen.getByText("Cancel"));
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	test("guidance edits propagate to the owner state", () => {
		const onGuidanceChange = jest.fn();
		render(
			<EmailReprocessForm {...baseProps} onGuidanceChange={onGuidanceChange} />,
		);

		fireEvent.changeText(
			screen.getByPlaceholderText("There's a permission slip due Friday."),
			"Check the attachment",
		);
		expect(onGuidanceChange).toHaveBeenCalledWith("Check the attachment");
	});

	test("prevents duplicate submits while a request is in flight", () => {
		const onSubmit = jest.fn();
		render(
			<EmailReprocessForm {...baseProps} submitting onSubmit={onSubmit} />,
		);

		fireEvent.press(screen.getByText("Reprocess"));
		expect(onSubmit).not.toHaveBeenCalled();
	});
});
