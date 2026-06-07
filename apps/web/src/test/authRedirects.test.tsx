import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { AUTH_SESSION_PERSISTENCE_KEY } from "../lib/authSessionPersistence";
import { routeTree } from "../routeTree.gen";

vi.mock("@convex/_generated/api", () => ({
	api: {
		users: {
			getCurrentUser: { name: "currentUser" },
		},
		households: {
			getCurrentHousehold: { name: "currentHousehold" },
		},
		invites: {
			prepareInviteRedirect: { name: "prepareInviteRedirect" },
		},
		meta_conversions: {
			reserveCompleteRegistration: { name: "reserveCompleteRegistration" },
			sendCompleteRegistration: { name: "sendCompleteRegistration" },
		},
	},
}));

const authState = {
	isLoading: false,
	isAuthenticated: false,
};

const authMocks = vi.hoisted(() => ({
	signInMock: vi.fn(),
	prepareInviteRedirectMock: vi.fn(),
	convexAuthProviderMock: vi.fn(
		(props: { children?: unknown }) => props.children,
	),
	reserveCompleteRegistrationMock: vi.fn(async () => ({
		eligible: false,
		reason: "start_gate_missing",
	})),
	sendCompleteRegistrationMock: vi.fn(async () => ({
		sent: false,
		reason: "missing_env",
	})),
}));
const {
	signInMock,
	prepareInviteRedirectMock,
	convexAuthProviderMock,
	reserveCompleteRegistrationMock,
	sendCompleteRegistrationMock,
} = authMocks;

vi.mock("convex/react", () => ({
	useConvexAuth: () => authState,
	useMutation: (reference: { name?: string }) =>
		reference?.name === "reserveCompleteRegistration"
			? authMocks.reserveCompleteRegistrationMock
			: authMocks.prepareInviteRedirectMock,
	useAction: () => authMocks.sendCompleteRegistrationMock,
}));

vi.mock("@/lib/convexQuery", () => ({
	convexQuery: (reference: { name: string }, args?: unknown) => ({
		queryKey: [reference.name, args ?? {}],
		queryFn: async () => undefined,
	}),
	useConvexQuery: () => undefined,
}));

vi.mock("@convex-dev/auth/react", () => ({
	ConvexAuthProvider: authMocks.convexAuthProviderMock,
	useAuthActions: () => ({
		signIn: authMocks.signInMock,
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

	const queryClient = new QueryClient();
	const router = createRouter({
		routeTree,
		context: { convex: {} as never, queryClient },
	});

	render(
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>,
	);

	return router;
}

beforeEach(() => {
	authState.isLoading = false;
	authState.isAuthenticated = false;
	signInMock.mockReset();
	prepareInviteRedirectMock.mockReset();
	convexAuthProviderMock.mockClear();
	reserveCompleteRegistrationMock.mockClear();
	sendCompleteRegistrationMock.mockClear();
	window.localStorage.clear();
	window.sessionStorage.clear();
});

describe("auth invite redirects", () => {
	test("exchanges invite links into handoffs for signed-out invitees", async () => {
		prepareInviteRedirectMock.mockResolvedValue({
			status: "pending",
			inviteHandoffId: "handoff_123",
		});
		const router = renderRoute("/accept-invite?token=abc");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/sign-up");
		});

		expect(router.state.location.href).toContain("/sign-up");

		const signInLink = await screen.findByRole("link", { name: "Sign in" });

		await waitFor(() => {
			const signInHref = signInLink.getAttribute("href");
			expect(signInHref).toContain("postAuth=onboarding");
			expect(signInHref).toContain("invite=handoff_123");
			expect(signInHref).not.toContain("token=");
		});
	});

	test("sends signed-in invitees with pending links straight to onboarding", async () => {
		authState.isAuthenticated = true;
		prepareInviteRedirectMock.mockResolvedValue({
			status: "pending",
			inviteHandoffId: "handoff_123",
		});
		const router = renderRoute("/accept-invite?token=abc");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/onboarding");
		});
		expect(router.state.location.search).toMatchObject({
			invite: "handoff_123",
		});
		expect(router.state.location.href).not.toContain("token=");
	});

	test("preserves terminal invite status through signed-out auth redirect", async () => {
		prepareInviteRedirectMock.mockResolvedValue({
			status: "revoked",
		});
		const router = renderRoute("/accept-invite?token=revoked-token");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/sign-up");
		});
		expect(router.state.location.search).toMatchObject({
			postAuth: "onboarding",
			inviteStatus: "revoked",
		});
		expect(router.state.location.href).not.toContain("token=");
		expect(router.state.location.href).not.toContain("invite=handoff");
	});

	test("treats missing invite tokens as onboarding invite status", async () => {
		const router = renderRoute("/accept-invite");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/sign-up");
		});
		expect(router.state.location.search).toMatchObject({
			postAuth: "onboarding",
			inviteStatus: "missing",
		});
	});

	test("falls back to missing invite status when invite preparation fails", async () => {
		prepareInviteRedirectMock.mockRejectedValue(new Error("network failed"));
		const router = renderRoute("/accept-invite?token=abc");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/sign-up");
		});
		expect(router.state.location.search).toMatchObject({
			postAuth: "onboarding",
			inviteStatus: "missing",
		});
		expect(router.state.location.href).not.toContain("token=");
	});

	test("redirects signed-in users back to onboarding with their invite handoff after sign in", async () => {
		authState.isAuthenticated = true;
		const router = renderRoute(
			"/sign-in?postAuth=onboarding&invite=handoff_123",
		);

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/onboarding");
		});

		expect(router.state.location.search).toMatchObject({
			invite: "handoff_123",
		});
	});

	test("falls back to stored invite redirect state when auth search is empty", async () => {
		window.sessionStorage.setItem(
			"solenne.authRedirectState",
			JSON.stringify({
				postAuth: "onboarding",
				invite: "handoff_123",
			}),
		);
		authState.isAuthenticated = true;
		const router = renderRoute("/sign-in");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/onboarding");
		});

		expect(router.state.location.search).toMatchObject({
			invite: "handoff_123",
		});
		expect(
			window.sessionStorage.getItem("solenne.authRedirectState"),
		).toBeNull();
	});

	test("redirects signed-up users back to onboarding with their invite handoff after sign up", async () => {
		authState.isAuthenticated = true;
		const router = renderRoute(
			"/sign-up?postAuth=onboarding&invite=handoff_123",
		);

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/onboarding");
		});

		expect(router.state.location.search).toMatchObject({
			invite: "handoff_123",
		});
	});

	test("preserves invite state in the sign-in link to sign-up", async () => {
		renderRoute("/sign-in?postAuth=onboarding&invite=handoff_123");

		const signUpLink = await screen.findByRole("link", {
			name: "Create an account",
		});
		const signUpHref = signUpLink.getAttribute("href");

		expect(signUpHref).toContain("/sign-up");
		expect(signUpHref).toContain("postAuth=onboarding");
		expect(signUpHref).toContain("invite=handoff_123");
		expect(signUpHref).not.toContain("token=");
	});

	test("preserves invite state in the sign-up link to sign-in", async () => {
		renderRoute("/sign-up?postAuth=onboarding&invite=handoff_123");

		const signInLink = await screen.findByRole("link", { name: "Sign in" });
		const signInHref = signInLink.getAttribute("href");

		expect(signInHref).toContain("/sign-in");
		expect(signInHref).toContain("postAuth=onboarding");
		expect(signInHref).toContain("invite=handoff_123");
		expect(signInHref).not.toContain("token=");
	});

	test("links auth legal text to the marketing legal pages", async () => {
		renderRoute("/sign-in");

		const termsLink = await screen.findByRole("link", { name: "Terms" });
		const privacyLink = screen.getByRole("link", { name: "Privacy Policy" });

		expect(termsLink).toHaveAttribute("href", "https://solenne.life/terms");
		expect(privacyLink).toHaveAttribute("href", "https://solenne.life/privacy");
	});

	test("persists only invite handoff ids in auth redirect state", async () => {
		renderRoute("/sign-in?postAuth=onboarding&invite=handoff_123");

		await waitFor(() => {
			expect(
				window.sessionStorage.getItem("solenne.authRedirectState"),
			).toContain("handoff_123");
		});
		expect(
			window.sessionStorage.getItem("solenne.authRedirectState"),
		).not.toContain("token");
	});

	test("keeps the default sign-in redirect to inbox when no invite state exists", async () => {
		authState.isAuthenticated = true;
		const router = renderRoute("/sign-in");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/inbox");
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

	test("starts Google sign-in with the invite-aware onboarding redirect", async () => {
		signInMock.mockResolvedValue({
			signingIn: false,
			redirect: new URL("https://example.convex.site/api/auth/signin/google"),
		});
		renderRoute("/sign-in?postAuth=onboarding&invite=handoff_123");

		fireEvent.click(
			await screen.findByRole("button", { name: "Continue with Google" }),
		);

		await waitFor(() => {
			expect(signInMock).toHaveBeenCalledWith("google", {
				redirectTo: "/onboarding?invite=handoff_123",
			});
		});
	});

	test("uses session storage when keep me signed in is unchecked", async () => {
		signInMock.mockResolvedValue({ signingIn: true });
		renderRoute("/sign-in");

		fireEvent.change(await screen.findByLabelText("Email"), {
			target: { value: "parent@example.com" },
		});
		fireEvent.change(screen.getByLabelText("Password"), {
			target: { value: "password123" },
		});
		fireEvent.click(screen.getByLabelText("Keep me signed in on this device"));
		fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

		await waitFor(() => {
			expect(signInMock).toHaveBeenCalledWith(
				"password",
				expect.objectContaining({
					email: "parent@example.com",
					password: "password123",
					flow: "signIn",
				}),
			);
		});
		expect(window.localStorage.getItem(AUTH_SESSION_PERSISTENCE_KEY)).toBe(
			"session",
		);
		const lastProviderProps = convexAuthProviderMock.mock.calls.at(-1)?.[0] as
			| { storage?: Storage }
			| undefined;
		expect(lastProviderProps?.storage).toBe(window.sessionStorage);
	});
});
