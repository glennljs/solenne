import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { EmailReprocessSheet } from "./EmailReprocessSheet";

const baseProps = {
	open: true,
	guidance: "",
	submitting: false,
	onOpenChange: vi.fn(),
	onGuidanceChange: vi.fn(),
	onSubmit: vi.fn(),
};

describe("EmailReprocessSheet", () => {
	test("renders title, optional guidance field, and counter", () => {
		render(<EmailReprocessSheet {...baseProps} guidance="Permission slip" />);

		expect(screen.getByText("Reprocess email")).toBeInTheDocument();
		const textarea = screen.getByPlaceholderText(
			"There's a permission slip due Friday.",
		);
		expect(textarea).toHaveAttribute("maxlength", "500");
		expect(screen.getByText("15/500")).toBeInTheDocument();
	});

	test("submits with the Reprocess button and cancels with Cancel", () => {
		const onSubmit = vi.fn();
		const onOpenChange = vi.fn();
		render(
			<EmailReprocessSheet
				{...baseProps}
				onSubmit={onSubmit}
				onOpenChange={onOpenChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Reprocess" }));
		expect(onSubmit).toHaveBeenCalledTimes(1);

		fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	test("guidance edits propagate to the owner state", () => {
		const onGuidanceChange = vi.fn();
		render(
			<EmailReprocessSheet
				{...baseProps}
				onGuidanceChange={onGuidanceChange}
			/>,
		);

		fireEvent.change(
			screen.getByPlaceholderText("There's a permission slip due Friday."),
			{ target: { value: "Check the attachment" } },
		);
		expect(onGuidanceChange).toHaveBeenCalledWith("Check the attachment");
	});

	test("prevents duplicate submits while a request is in flight", () => {
		const onSubmit = vi.fn();
		render(
			<EmailReprocessSheet {...baseProps} submitting onSubmit={onSubmit} />,
		);

		const reprocessButton = screen.getByRole("button", { name: "Reprocess" });
		expect(reprocessButton).toBeDisabled();
		fireEvent.click(reprocessButton);
		expect(onSubmit).not.toHaveBeenCalled();
	});
});
