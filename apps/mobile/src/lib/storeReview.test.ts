jest.mock("expo-store-review", () => ({
	isAvailableAsync: jest.fn(),
	requestReview: jest.fn(),
	storeUrl: jest.fn(),
}));

jest.mock("expo-linking", () => ({
	openURL: jest.fn(() => Promise.resolve()),
}));

import * as Linking from "expo-linking";
import * as StoreReview from "expo-store-review";
import { openWriteReview } from "./storeReview";

const mockStoreUrl = StoreReview.storeUrl as jest.MockedFunction<
	typeof StoreReview.storeUrl
>;
const mockOpenURL = Linking.openURL as jest.MockedFunction<
	typeof Linking.openURL
>;

describe("openWriteReview", () => {
	beforeEach(() => jest.clearAllMocks());

	test("appends the write-review action with ? when the store URL has no query", async () => {
		mockStoreUrl.mockReturnValue("https://apps.apple.com/app/id123456789");

		await expect(openWriteReview()).resolves.toBe(true);
		expect(mockOpenURL).toHaveBeenCalledWith(
			"https://apps.apple.com/app/id123456789?action=write-review",
		);
	});

	test("appends with & when the store URL already has a query string", async () => {
		mockStoreUrl.mockReturnValue("https://apps.apple.com/app/id123?mt=8");

		await openWriteReview();
		expect(mockOpenURL).toHaveBeenCalledWith(
			"https://apps.apple.com/app/id123?mt=8&action=write-review",
		);
	});

	test("no-ops when the store URL is not configured", async () => {
		mockStoreUrl.mockReturnValue(null);

		await expect(openWriteReview()).resolves.toBe(false);
		expect(mockOpenURL).not.toHaveBeenCalled();
	});
});
