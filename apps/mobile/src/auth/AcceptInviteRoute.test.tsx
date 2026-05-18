import { render, waitFor } from "@testing-library/react-native";
import AcceptInviteRoute from "../../app/accept-invite";

const mockRouterReplace = jest.fn();
const mockPrepareInviteRedirect = jest.fn();
let mockSearchParams: { token?: string } = {};
let mockAuthState = {
	isLoading: false,
	isAuthenticated: false,
};

jest.mock("expo-router", () => ({
	useLocalSearchParams: () => mockSearchParams,
	useRouter: () => ({
		replace: mockRouterReplace,
	}),
}));

jest.mock("convex/react", () => ({
	useConvexAuth: () => mockAuthState,
	useMutation: () => mockPrepareInviteRedirect,
}));

jest.mock("@/convex/api", () => ({
	api: {
		invites: {
			prepareInviteRedirect: "prepareInviteRedirect",
		},
	},
}));

describe("AcceptInviteRoute", () => {
	beforeEach(() => {
		mockRouterReplace.mockReset();
		mockPrepareInviteRedirect.mockReset();
		mockSearchParams = {};
		mockAuthState = {
			isLoading: false,
			isAuthenticated: false,
		};
	});

	test("exchanges signed-out pending invite links into sign-up handoffs", async () => {
		mockSearchParams = { token: "invite-token" };
		mockPrepareInviteRedirect.mockResolvedValue({
			status: "pending",
			inviteHandoffId: "handoff_123",
		});

		render(<AcceptInviteRoute />);

		await waitFor(() => {
			expect(mockRouterReplace).toHaveBeenCalledWith({
				pathname: "/sign-up",
				params: {
					postAuth: "onboarding",
					invite: "handoff_123",
				},
			});
		});
		expect(mockPrepareInviteRedirect).toHaveBeenCalledWith({
			token: "invite-token",
		});
	});

	test("sends signed-in pending invitees directly to onboarding", async () => {
		mockSearchParams = { token: "invite-token" };
		mockAuthState = {
			isLoading: false,
			isAuthenticated: true,
		};
		mockPrepareInviteRedirect.mockResolvedValue({
			status: "pending",
			inviteHandoffId: "handoff_123",
		});

		render(<AcceptInviteRoute />);

		await waitFor(() => {
			expect(mockRouterReplace).toHaveBeenCalledWith({
				pathname: "/onboarding",
				params: {
					invite: "handoff_123",
				},
			});
		});
	});

	test("preserves terminal invite statuses for signed-out invitees", async () => {
		mockSearchParams = { token: "revoked-token" };
		mockPrepareInviteRedirect.mockResolvedValue({
			status: "revoked",
		});

		render(<AcceptInviteRoute />);

		await waitFor(() => {
			expect(mockRouterReplace).toHaveBeenCalledWith({
				pathname: "/sign-up",
				params: {
					postAuth: "onboarding",
					inviteStatus: "revoked",
				},
			});
		});
	});

	test("falls back to missing invite status when there is no token", async () => {
		render(<AcceptInviteRoute />);

		await waitFor(() => {
			expect(mockRouterReplace).toHaveBeenCalledWith({
				pathname: "/sign-up",
				params: {
					postAuth: "onboarding",
					inviteStatus: "missing",
				},
			});
		});
		expect(mockPrepareInviteRedirect).not.toHaveBeenCalled();
	});
});
