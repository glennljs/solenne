jest.mock("@expo/vector-icons", () => ({
	Feather: ({ name }: { name: string }) => {
		const { Text } = require("react-native");
		return <Text>{name}</Text>;
	},
}));
jest.mock("@/lib/analytics", () => ({ trackEvent: jest.fn() }));
jest.mock("@/lib/haptics", () => ({ hapticSelection: jest.fn() }));
jest.mock("@/lib/contacts", () => ({
	isContactsAvailable: jest.fn(() => true),
	presentAddForwardingContact: jest.fn(() => Promise.resolve("created")),
}));

import { fireEvent, render, waitFor } from "@testing-library/react-native";

import { trackEvent } from "@/lib/analytics";
import {
	isContactsAvailable,
	presentAddForwardingContact,
} from "@/lib/contacts";
import { AddToContactsButton } from "./AddToContactsButton";

const mockTrackEvent = trackEvent as jest.MockedFunction<typeof trackEvent>;
const mockIsAvailable = isContactsAvailable as jest.MockedFunction<
	typeof isContactsAvailable
>;
const mockPresent = presentAddForwardingContact as jest.MockedFunction<
	typeof presentAddForwardingContact
>;

const ADDRESS = "lee-family@solenne.app";

describe("AddToContactsButton", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		mockIsAvailable.mockReturnValue(true);
		mockPresent.mockResolvedValue("created");
	});

	test("renders nothing when Contacts is unavailable", () => {
		mockIsAvailable.mockReturnValue(false);
		const { queryByRole } = render(
			<AddToContactsButton
				forwardingAddress={ADDRESS}
				source="onboarding_simple"
			/>,
		);
		expect(queryByRole("button")).toBeNull();
	});

	test("tracks forwarding_contact_saved with the source on success", async () => {
		const { getByRole } = render(
			<AddToContactsButton
				forwardingAddress={ADDRESS}
				source="onboarding_simple"
			/>,
		);

		fireEvent.press(getByRole("button"));

		await waitFor(() =>
			expect(mockTrackEvent).toHaveBeenCalledWith("forwarding_contact_saved", {
				source: "onboarding_simple",
			}),
		);
		expect(mockPresent).toHaveBeenCalledWith(ADDRESS);
	});

	test("does not track when the user cancels", async () => {
		mockPresent.mockResolvedValue("cancelled");
		const { getByRole } = render(
			<AddToContactsButton
				forwardingAddress={ADDRESS}
				source="inbox_empty_state"
			/>,
		);

		fireEvent.press(getByRole("button"));

		await waitFor(() => expect(mockPresent).toHaveBeenCalled());
		expect(mockTrackEvent).not.toHaveBeenCalled();
	});

	test("shows a manual fallback message when presenting fails", async () => {
		mockPresent.mockResolvedValue("failed");
		const { getByRole, findByText } = render(
			<AddToContactsButton
				forwardingAddress={ADDRESS}
				source="inbox_empty_state"
			/>,
		);

		fireEvent.press(getByRole("button"));

		expect(
			await findByText(/manually as a contact called Solenne/i),
		).toBeTruthy();
		expect(mockTrackEvent).not.toHaveBeenCalled();
	});
});
