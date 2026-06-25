jest.mock("react-native-purchases-ui", () => ({
	__esModule: true,
	PAYWALL_RESULT: {
		CANCELLED: "CANCELLED",
		ERROR: "ERROR",
		NOT_PRESENTED: "NOT_PRESENTED",
		PURCHASED: "PURCHASED",
		RESTORED: "RESTORED",
	},
	default: {
		presentCustomerCenter: jest.fn(() => Promise.resolve()),
		presentPaywallIfNeeded: jest.fn(() => Promise.resolve("NOT_PRESENTED")),
	},
}));

import {
	getRevenueCatErrorMessage,
	isRestoreLinkedElsewhereError,
	RESTORE_LINKED_ELSEWHERE_MESSAGE,
} from "./revenueCatNative";

describe("revenueCatNative restore error parsing", () => {
	test("recognizes structured Convex restore conflict errors", () => {
		const error = {
			data: {
				code: "restore_linked_elsewhere",
				message: "This App Store purchase is linked to another Solenne account",
			},
			message:
				"[CONVEX A(billing:syncCurrentUserRestoredBillingState)] Server Error",
		};

		expect(isRestoreLinkedElsewhereError(error)).toBe(true);
		expect(getRevenueCatErrorMessage(error)).toBe(
			"This App Store purchase is linked to another Solenne account",
		);
	});

	test("recognizes raw Convex restore conflict messages", () => {
		const error = new Error(
			"[CONVEX A(billing:syncCurrentUserRestoredBillingState)] Server Error Uncaught ConvexError: This App Store purchase is linked to another Solenne account at ensureProviderPurchaseCanLink",
		);

		expect(isRestoreLinkedElsewhereError(error)).toBe(true);
	});

	test("does not classify unrelated billing errors as restore conflicts", () => {
		const error = new Error("Network request failed");

		expect(isRestoreLinkedElsewhereError(error)).toBe(false);
		expect(getRevenueCatErrorMessage(error)).toBe("Network request failed");
		expect(RESTORE_LINKED_ELSEWHERE_MESSAGE).toContain(
			"linked to another Solenne account",
		);
	});
});
