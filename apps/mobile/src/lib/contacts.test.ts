jest.mock("expo-contacts", () => ({
	Contact: {
		presentCreateForm: jest.fn(() => Promise.resolve(true)),
	},
}));

import { Contact } from "expo-contacts";
import { isContactsAvailable, presentAddForwardingContact } from "./contacts";

const mockPresentCreateForm = Contact.presentCreateForm as jest.MockedFunction<
	typeof Contact.presentCreateForm
>;

describe("presentAddForwardingContact", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		(Contact as { presentCreateForm: unknown }).presentCreateForm =
			mockPresentCreateForm;
		mockPresentCreateForm.mockResolvedValue(true);
	});

	test("presents a Solenne contact pre-filled with the forwarding email", async () => {
		await presentAddForwardingContact("lee-family@solenne.app");

		expect(mockPresentCreateForm).toHaveBeenCalledWith({
			givenName: "Solenne",
			emails: [{ label: "Solenne", address: "lee-family@solenne.app" }],
		});
	});

	test("returns 'created' when the user saves the contact", async () => {
		mockPresentCreateForm.mockResolvedValue(true);
		await expect(presentAddForwardingContact("a@solenne.app")).resolves.toBe(
			"created",
		);
	});

	test("returns 'cancelled' when the user dismisses the form", async () => {
		mockPresentCreateForm.mockResolvedValue(false);
		await expect(presentAddForwardingContact("a@solenne.app")).resolves.toBe(
			"cancelled",
		);
	});

	test("returns 'failed' (never throws) when presenting rejects", async () => {
		mockPresentCreateForm.mockRejectedValue(new Error("boom"));
		await expect(presentAddForwardingContact("a@solenne.app")).resolves.toBe(
			"failed",
		);
	});

	test("returns 'unavailable' when the native module is missing", async () => {
		(Contact as { presentCreateForm: unknown }).presentCreateForm = undefined;
		expect(isContactsAvailable()).toBe(false);
		await expect(presentAddForwardingContact("a@solenne.app")).resolves.toBe(
			"unavailable",
		);
	});
});
