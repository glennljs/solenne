import { Contact, type CreateContactRecord } from "expo-contacts";

import { log } from "@/lib/logger";

/**
 * Outcome of presenting the native "Create Contact" form pre-filled with the
 * Solenne forwarding address.
 * - `created`: the user saved the new contact.
 * - `cancelled`: the user dismissed the form without saving.
 * - `unavailable`: the native Contacts module isn't present in this build.
 * - `failed`: presenting the form threw — treated as a graceful fallback case.
 */
export type AddContactResult =
	| "created"
	| "cancelled"
	| "unavailable"
	| "failed";

/**
 * Whether the native Contacts module is present. The app ships as a custom
 * dev-client build (never Expo Go) and expo-updates uses a fingerprint runtime
 * version, so JS can't reach a binary built without this native module — but we
 * still feature-detect so the button hides instead of throwing in any
 * environment lacking it.
 */
export const isContactsAvailable = (): boolean => {
	try {
		return typeof Contact?.presentCreateForm === "function";
	} catch {
		return false;
	}
};

/**
 * Presents the native "Create Contact" form pre-filled with the Solenne
 * forwarding address as an email on a contact named "Solenne". The user
 * explicitly saves from the native UI — we never write to the address book
 * silently.
 *
 * Per the expo-contacts docs, `presentCreateForm` manages contact permission
 * itself (the OS handles the save from the native form), so no runtime
 * permission request is needed before presenting. Any failure resolves to
 * `"failed"` so callers can surface a manual fallback instead of crashing.
 */
export const presentAddForwardingContact = async (
	forwardingAddress: string,
): Promise<AddContactResult> => {
	if (!isContactsAvailable()) return "unavailable";

	const record: CreateContactRecord = {
		givenName: "Solenne",
		emails: [{ label: "Solenne", address: forwardingAddress }],
	};

	try {
		const created = await Contact.presentCreateForm(record);
		return created ? "created" : "cancelled";
	} catch (error) {
		log.warn("Contact.presentCreateForm failed", {
			error: error instanceof Error ? error.message : String(error),
		});
		return "failed";
	}
};
