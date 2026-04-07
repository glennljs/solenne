import { RouterProvider, createRouter } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { routeTree } from "../routeTree.gen";

const authState = {
	isLoading: false,
	isAuthenticated: false,
};

const signInMock = vi.fn();

vi.mock("convex/react", () => ({
	useConvexAuth: () => authState,
	useQuery: () => undefined,
}));

vi.mock("@convex-dev/auth/react", () => ({
	ConvexAuthProvider: ({ children }: PropsWithChildren) => <>{children}</>,
	useAuthActions: () => ({
		signIn: signInMock,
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

function renderRoute(initialPath: string) {
	window.history.replaceState({}, "", initialPath);

	const router = createRouter({
		routeTree,
		context: { convex: {} as never },
	});

	render(<RouterProvider router={router} />);

	return router;
}

beforeEach(() => {
	authState.isLoading = false;
	authState.isAuthenticated = false;
	signInMock.mockReset();
	window.sessionStorage.clear();
});

describe("auth invite redirects", () => {
	test("preserves onboarding intent and token when a signed-out invitee opens the invite link", async () => {
		const router = renderRoute("/onboarding?token=abc");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/sign-up");
		});

		expect(router.state.location.href).toContain("/sign-up");

		const signInLink = await screen.findByRole("link", { name: "Sign in" });

		await waitFor(() => {
			const signInHref = signInLink.getAttribute("href");
			expect(signInHref).toContain("postAuth=onboarding");
			expect(signInHref).toContain("token=abc");
		});
	});

	test("redirects signed-in users back to onboarding with their invite token after sign in", async () => {
		authState.isAuthenticated = true;
		const router = renderRoute("/sign-in?postAuth=onboarding&token=abc");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/onboarding");
		});

		expect(router.state.location.search).toMatchObject({
			token: "abc",
		});
	});

	test("falls back to stored invite redirect state when auth search is empty", async () => {
		window.sessionStorage.setItem(
			"solenne.authRedirectState",
			JSON.stringify({
				postAuth: "onboarding",
				token: "abc",
			}),
		);
		authState.isAuthenticated = true;
		const router = renderRoute("/sign-in");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/onboarding");
		});

		expect(router.state.location.search).toMatchObject({
			token: "abc",
		});
		expect(window.sessionStorage.getItem("solenne.authRedirectState")).toBeNull();
	});

	test("redirects signed-up users back to onboarding with their invite token after sign up", async () => {
		authState.isAuthenticated = true;
		const router = renderRoute("/sign-up?postAuth=onboarding&token=abc");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/onboarding");
		});

		expect(router.state.location.search).toMatchObject({
			token: "abc",
		});
	});

	test("preserves invite state in the sign-in link to sign-up", async () => {
		renderRoute("/sign-in?postAuth=onboarding&token=abc");

		const signUpLink = await screen.findByRole("link", { name: "Sign up" });
		const signUpHref = signUpLink.getAttribute("href");

		expect(signUpHref).toContain("/sign-up");
		expect(signUpHref).toContain("postAuth=onboarding");
		expect(signUpHref).toContain("token=abc");
	});

	test("preserves invite state in the sign-up link to sign-in", async () => {
		renderRoute("/sign-up?postAuth=onboarding&token=abc");

		const signInLink = await screen.findByRole("link", { name: "Sign in" });
		const signInHref = signInLink.getAttribute("href");

		expect(signInHref).toContain("/sign-in");
		expect(signInHref).toContain("postAuth=onboarding");
		expect(signInHref).toContain("token=abc");
	});

	test("keeps the default sign-in redirect to dashboard when no invite state exists", async () => {
		authState.isAuthenticated = true;
		const router = renderRoute("/sign-in");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/dashboard");
		});
	});

	test("keeps the default sign-up redirect to onboarding when no invite state exists", async () => {
		authState.isAuthenticated = true;
		const router = renderRoute("/sign-up");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/onboarding");
		});

		expect(router.state.location.search).toEqual({});
	});
});
