import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { ProfileSection } from "./ProfileSection";

const mockedApi = vi.hoisted(() => ({
	users: {
		getCurrentUser: { name: "getCurrentUser" },
		updateProfile: { name: "updateProfile" },
	},
}));

let currentUser:
	| {
			_id: string;
			email?: string;
			name?: string;
			timezone?: string;
	  }
	| null
	| undefined;

const updateProfileMock = vi.hoisted(() => vi.fn(async () => undefined));

vi.mock("@convex/_generated/api", () => ({
	api: mockedApi,
}));

vi.mock("convex/react", () => ({
	useMutation: (fn: { name: string }) => {
		if (fn.name === "updateProfile") {
			return updateProfileMock;
		}
		return async () => undefined;
	},
	useQuery: (fn: { name: string }) => {
		if (fn.name === "getCurrentUser") {
			return currentUser;
		}
		return null;
	},
}));

describe("ProfileSection", () => {
	beforeEach(() => {
		currentUser = undefined;
		updateProfileMock.mockClear();
	});

	test("hydrates the form when the current user first loads", async () => {
		const { rerender } = render(<ProfileSection />);

		currentUser = {
			_id: "user_1",
			email: "alex@example.com",
			name: "Alex",
			timezone: "America/New_York",
		};
		rerender(<ProfileSection />);

		await waitFor(() => {
			expect(screen.getByLabelText("Display name")).toHaveValue("Alex");
		});
	});

	test("preserves in-progress edits across reactive user updates", () => {
		currentUser = {
			_id: "user_1",
			email: "alex@example.com",
			name: "Alex",
			timezone: "America/New_York",
		};

		const { rerender } = render(<ProfileSection />);

		fireEvent.change(screen.getByLabelText("Display name"), {
			target: { value: "Draft name" },
		});

		currentUser = {
			_id: "user_1",
			email: "alex@example.com",
			name: "Server name",
			timezone: "Europe/Paris",
		};
		rerender(<ProfileSection />);

		expect(screen.getByLabelText("Display name")).toHaveValue("Draft name");
	});
});
