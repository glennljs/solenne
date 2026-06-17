import { render, waitFor } from "@testing-library/react-native";
import { RevenueCatBridge } from "./RevenueCatBridge";

const anonymousRevenueCatUserId = "$RCAnonymousID:anon";

const mockState: {
	user: { _id: string } | null | undefined;
	configured: boolean;
	revenueCatAppUserId: string;
} = {
	user: undefined,
	configured: false,
	revenueCatAppUserId: anonymousRevenueCatUserId,
};

jest.mock("convex/react", () => ({
	useQuery: () => mockState.user,
}));

jest.mock("@/convex/api", () => ({
	api: { users: { getCurrentUser: "getCurrentUser" } },
}));

const mockEnsure = jest.fn((_key: string) => {});
const mockGetAppUserId = jest.fn(() =>
	Promise.resolve(mockState.revenueCatAppUserId),
);
const mockLogIn = jest.fn((id: string) => {
	mockState.revenueCatAppUserId = id;
	return Promise.resolve();
});
const mockLogOut = jest.fn(() => {
	mockState.revenueCatAppUserId = anonymousRevenueCatUserId;
	return Promise.resolve();
});

jest.mock("@/lib/revenueCatNative", () => ({
	getRevenueCatIosKey: () => "appl_key",
	ensureRevenueCatConfigured: (key: string) => {
		mockState.configured = true;
		mockEnsure(key);
	},
	getRevenueCatAppUserId: () => mockGetAppUserId(),
	isRevenueCatAnonymousAppUserId: (id: string) =>
		id.startsWith("$RCAnonymousID:"),
	logInRevenueCat: (id: string) => mockLogIn(id),
	logOutRevenueCat: () => mockLogOut(),
}));

beforeEach(() => {
	jest.clearAllMocks();
	mockState.user = undefined;
	mockState.configured = false;
	mockState.revenueCatAppUserId = anonymousRevenueCatUserId;
	mockLogIn.mockImplementation((id: string) => {
		mockState.revenueCatAppUserId = id;
		return Promise.resolve();
	});
	mockLogOut.mockImplementation(() => {
		mockState.revenueCatAppUserId = anonymousRevenueCatUserId;
		return Promise.resolve();
	});
});

describe("RevenueCatBridge", () => {
	test("configures and logs in the signed-in user", async () => {
		mockState.user = { _id: "u1" };

		render(<RevenueCatBridge />);

		await waitFor(() => {
			expect(mockEnsure).toHaveBeenCalledWith("appl_key");
			expect(mockLogIn).toHaveBeenCalledWith("u1");
		});
		expect(mockLogOut).not.toHaveBeenCalled();
	});

	test("logs out when the user signs out", async () => {
		mockState.revenueCatAppUserId = "u1";
		mockState.user = null;

		render(<RevenueCatBridge />);

		await waitFor(() => {
			expect(mockLogOut).toHaveBeenCalled();
		});
	});

	test("logs out before logging in when switching identified users", async () => {
		let releaseLogout: (() => void) | undefined;
		mockState.revenueCatAppUserId = "u1";
		mockState.user = { _id: "u2" };
		mockLogOut.mockImplementationOnce(
			() =>
				new Promise<void>((resolve) => {
					releaseLogout = () => {
						mockState.revenueCatAppUserId = anonymousRevenueCatUserId;
						resolve();
					};
				}),
		);

		render(<RevenueCatBridge />);

		await waitFor(() => {
			expect(mockLogOut).toHaveBeenCalledTimes(1);
		});
		expect(mockLogIn).not.toHaveBeenCalled();

		releaseLogout?.();

		await waitFor(() => {
			expect(mockLogIn).toHaveBeenCalledWith("u2");
		});
	});
});
