import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { getDetectedDateFormatPreference } from "../settings/settingsData";
import { CreateHouseholdForm } from "./CreateHouseholdForm";

const navigateMock = vi.fn();
const createHouseholdMock = vi.fn();

vi.mock("convex/react", () => ({
	useMutation: () => createHouseholdMock,
}));

vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => navigateMock,
}));

vi.mock("posthog-js", () => ({
	default: {
		capture: vi.fn(),
	},
}));

describe("CreateHouseholdForm", () => {
	beforeEach(() => {
		createHouseholdMock.mockReset();
		navigateMock.mockReset();
		createHouseholdMock.mockResolvedValue("household_123");
	});

	test("sends creators to onboarding after household creation", async () => {
		render(<CreateHouseholdForm />);

		fireEvent.change(screen.getByLabelText("Your name"), {
			target: { value: "Jane Smith" },
		});
		fireEvent.change(screen.getByLabelText("Household name"), {
			target: { value: "Smith Family" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Create household" }));

		await waitFor(() => {
			expect(createHouseholdMock).toHaveBeenCalledWith({
				name: "Smith Family",
				timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
				dateFormatPreference: getDetectedDateFormatPreference(),
				displayName: "Jane Smith",
			});
		});

		await waitFor(() => {
			expect(navigateMock).toHaveBeenCalledWith({
				to: "/onboarding",
				search: {
					step: undefined,
					tab: undefined,
					invite: undefined,
					inviteStatus: undefined,
				},
			});
		});
	});

	test("applies a suggested name that arrives after mount", () => {
		const { rerender } = render(<CreateHouseholdForm />);

		expect(screen.getByLabelText("Your name")).toHaveValue("");

		rerender(<CreateHouseholdForm suggestedDisplayName="Alex Parent" />);

		expect(screen.getByLabelText("Your name")).toHaveValue("Alex Parent");
	});

	test("does not overwrite a display name the user already edited", () => {
		const { rerender } = render(<CreateHouseholdForm />);

		fireEvent.change(screen.getByLabelText("Your name"), {
			target: { value: "Manual Name" },
		});
		rerender(<CreateHouseholdForm suggestedDisplayName="Alex Parent" />);

		expect(screen.getByLabelText("Your name")).toHaveValue("Manual Name");
	});
});
