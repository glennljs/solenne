import { createRouter, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const queryRefs = {
	currentUser: { name: "currentUser" },
	currentHousehold: { name: "currentHousehold" },
	householdMembers: { name: "householdMembers" },
	pendingInvites: { name: "pendingInvites" },
};

const mutationMock = vi.fn();
const authState = {
	isLoading: false,
	isAuthenticated: true,
};

vi.mock("@convex/_generated/api", () => ({
	api: {
		users: {
			getCurrentUser: queryRefs.currentUser,
		},
		households: {
			getCurrentHousehold: queryRefs.currentHousehold,
			updateName: { name: "updateName" },
		},
		household_members: {
			getMembersWithUsers: queryRefs.householdMembers,
			removeMember: { name: "removeMember" },
		},
		invites: {
			listPendingInvites: queryRefs.pendingInvites,
			sendInvite: { name: "sendInvite" },
			resendPendingInvite: { name: "resendPendingInvite" },
			revokePendingInvite: { name: "revokePendingInvite" },
		},
		forwarding: {
			getCurrentHouseholdForwardingInbox: { name: "forwardingInbox" },
		},
	},
}));

vi.mock("convex/react", () => ({
	useConvexAuth: () => authState,
	useMutation: () => mutationMock,
}));

vi.mock("@/lib/convexQuery", () => ({
	useConvexQuery: (reference: { name: string }) => {
		if (reference === queryRefs.currentUser) {
			return {
				_id: "user_1",
				name: "Glenn Lee",
				email: "glenn@example.com",
			};
		}

		if (reference === queryRefs.currentHousehold) {
			return {
				_id: "household_1",
				name: "Oak House",
			};
		}

		if (reference === queryRefs.householdMembers) {
			return [
				{
					member: {
						_id: "member_1",
						userId: "user_1",
						role: "owner",
					},
					user: {
						_id: "user_1",
						name: "Glenn Lee",
						email: "glenn@example.com",
					},
				},
			];
		}

		if (reference === queryRefs.pendingInvites) {
			return [];
		}

		return undefined;
	},
}));

vi.mock("@convex-dev/auth/react", () => ({
	ConvexAuthProvider: ({ children }: PropsWithChildren) => <>{children}</>,
	useAuthActions: () => ({
		signIn: vi.fn(),
		signOut: vi.fn(),
	}),
}));

vi.mock("posthog-js", () => ({
	default: {
		capture: vi.fn(),
		init: vi.fn(),
		identify: vi.fn(),
		reset: vi.fn(),
	},
}));

vi.mock("posthog-js/react", () => ({
	PostHogProvider: ({ children }: PropsWithChildren) => <>{children}</>,
}));

vi.mock("../lib/useSignOut", () => ({
	useSignOut: () => vi.fn(),
}));

const { routeTree } = await import("../routeTree.gen");

function renderRoute(initialPath: string) {
	window.history.replaceState({}, "", initialPath);

	const router = createRouter({
		routeTree,
		context: { convex: {} as never },
	});

	render(<RouterProvider router={router} />);

	return router;
}

describe("settings route", () => {
	beforeEach(() => {
		authState.isLoading = false;
		authState.isAuthenticated = true;
		mutationMock.mockReset();
	});

	test("opens the invite composer inline from household settings", async () => {
		const router = renderRoute("/settings");

		fireEvent.click(await screen.findByRole("button", { name: "Household" }));
		fireEvent.click(
			await screen.findByRole("button", { name: "Invite member" }),
		);

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/settings");
		});
		expect(screen.getByLabelText("Partner's email")).toBeInTheDocument();
	});
});
