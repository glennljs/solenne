import { createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const queryRefs = {
	currentUser: { name: "currentUser" },
	currentHousehold: { name: "currentHousehold" },
	householdMembers: { name: "householdMembers" },
};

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
		},
		household_members: {
			getMembersWithUsers: queryRefs.householdMembers,
		},
	},
}));

vi.mock("convex/react", () => ({
	useConvexAuth: () => authState,
	useMutation: () => vi.fn(),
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
					member: { _id: "member_1" },
					user: {
						_id: "user_1",
						name: "Glenn Lee",
						email: "glenn@example.com",
					},
				},
			];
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
		init: vi.fn(),
		identify: vi.fn(),
		reset: vi.fn(),
	},
}));

vi.mock("posthog-js/react", () => ({
	PostHogProvider: ({ children }: PropsWithChildren) => <>{children}</>,
}));

vi.mock("../components/routes/inbox/OperationalInboxPage", () => ({
	OperationalInboxPage: () => <div>Operational inbox page</div>,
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

describe("signed-in shell routes", () => {
	beforeEach(() => {
		authState.isLoading = false;
		authState.isAuthenticated = true;
	});

	test("renders the operational inbox as the signed-in landing surface", async () => {
		renderRoute("/inbox");

		expect(
			await screen.findByText("Operational inbox page"),
		).toBeInTheDocument();
		expect(
			screen.getAllByRole("link", { name: "Inbox" }).length,
		).toBeGreaterThan(0);
		expect(
			screen.getAllByRole("link", { name: "Calendar" }).length,
		).toBeGreaterThan(0);
		expect(
			screen.getAllByRole("link", { name: "Settings" }).length,
		).toBeGreaterThan(0);
	});

	test("redirects the root route to the operational inbox", async () => {
		const router = renderRoute("/");

		await screen.findByText("Operational inbox page");
		expect(router.state.location.pathname).toBe("/inbox");
	});
});
