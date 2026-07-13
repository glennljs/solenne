import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const queryRefs = {
	currentUser: { name: "currentUser" },
	onboardingStep: { name: "onboardingStep" },
	currentHousehold: { name: "currentHousehold" },
	householdMembers: { name: "householdMembers" },
	inviteInfo: { name: "inviteInfo" },
	billingAccess: { name: "billingAccess" },
};

const mutationMock = vi.fn();
const reserveCompleteRegistrationMock = vi.fn(async () => ({
	eligible: false,
	reason: "start_gate_missing",
}));
const sendCompleteRegistrationMock = vi.fn(async () => ({
	sent: false,
	reason: "missing_env",
}));
const authState = {
	isLoading: false,
	isAuthenticated: true,
};

let stepState:
	| {
			applicability: "completed" | "noHousehold" | "notCreator" | "pending";
			householdName?: string;
			forwardingAddress?: string;
			gmailVerification?: {
				messageId: string;
				receivedAt: number;
				confirmationUrl?: string;
			} | null;
	  }
	| undefined;

vi.mock("@convex/_generated/api", () => ({
	api: {
		auth: {
			getPasswordCapabilities: { name: "getPasswordCapabilities" },
			changePassword: { name: "changePassword" },
		},
		users: {
			getCurrentUser: queryRefs.currentUser,
		},
		onboarding: {
			getForwardingFilterStepState: queryRefs.onboardingStep,
			completeForwardingFilterStep: { name: "completeForwardingFilterStep" },
		},
		households: {
			getCurrentHousehold: queryRefs.currentHousehold,
		},
		household_members: {
			getMembersWithUsers: queryRefs.householdMembers,
		},
		billing: {
			getAccess: queryRefs.billingAccess,
		},
		invites: {
			getInviteInfoFromHandoff: queryRefs.inviteInfo,
			acceptInvite: { name: "acceptInvite" },
		},
		meta_conversions: {
			reserveCompleteRegistration: { name: "reserveCompleteRegistration" },
			sendCompleteRegistration: { name: "sendCompleteRegistration" },
		},
	},
}));

vi.mock("convex/react", () => ({
	useConvexAuth: () => authState,
	useMutation: (reference: { name?: string }) =>
		reference?.name === "reserveCompleteRegistration"
			? reserveCompleteRegistrationMock
			: mutationMock,
	useAction: () => sendCompleteRegistrationMock,
}));

vi.mock("@/lib/convexQuery", () => ({
	convexQuery: (reference: { name: string }, args?: unknown) => ({
		queryKey: [reference.name, args ?? {}],
		queryFn: async () => {
			if (reference === queryRefs.onboardingStep) {
				return stepState ?? null;
			}

			return null;
		},
	}),
	useConvexQuery: (reference: { name: string }) => {
		if (reference === queryRefs.currentUser) {
			return {
				_id: "user_1",
				name: "Glenn Lee",
				email: "glenn@example.com",
			};
		}
		if (reference === queryRefs.onboardingStep) {
			return stepState;
		}
		if (reference === queryRefs.currentHousehold) {
			return { _id: "household_1", name: "Oak House" };
		}
		if (reference === queryRefs.householdMembers) {
			return [];
		}
		if (reference === queryRefs.billingAccess) {
			// Default: enforcement dark, so the trial paywall step stays hidden and
			// these tests keep asserting the household/forwarding flow as before.
			return { enforced: false, entitlementActive: false };
		}
		if (reference === queryRefs.inviteInfo) {
			return undefined;
		}
		return [];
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

const { routeTree } = await import("../routeTree.gen");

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

describe("onboarding route", () => {
	beforeEach(() => {
		authState.isLoading = false;
		authState.isAuthenticated = true;
		mutationMock.mockReset();
		reserveCompleteRegistrationMock.mockClear();
		sendCompleteRegistrationMock.mockClear();
		vi.mocked(window.scrollTo).mockClear();
		stepState = undefined;
	});

	test("renders the create-or-join onboarding screen when no household exists", async () => {
		stepState = {
			applicability: "noHousehold",
		};

		renderRoute("/onboarding");

		expect(
			await screen.findByRole("heading", { name: /set up your household/i }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Create household" }),
		).toBeInTheDocument();
	});

	test("keeps the active onboarding tab in route search state", async () => {
		stepState = {
			applicability: "noHousehold",
		};

		const router = renderRoute("/onboarding");

		expect(
			await screen.findByRole("button", { name: "Create household" }),
		).toBeInTheDocument();

		vi.mocked(window.scrollTo).mockClear();
		fireEvent.click(screen.getByRole("radio", { name: "Join with invite" }));

		await waitFor(() => {
			expect(router.state.location.search.tab).toBe("join");
		});
		await waitFor(() => {
			expect(window.scrollTo).toHaveBeenCalledWith({
				left: 0,
				top: 0,
				behavior: "auto",
			});
		});
		expect(screen.getByText("Join from your invite email")).toBeInTheDocument();

		await router.navigate({
			to: "/onboarding",
			search: {
				step: undefined,
				tab: undefined,
				invite: undefined,
				inviteStatus: undefined,
			},
			replace: true,
		});

		await waitFor(() => {
			expect(router.state.location.search.tab).toBeUndefined();
		});
		expect(
			screen.getByRole("button", { name: "Create household" }),
		).toBeInTheDocument();
	});

	test("renders the forwarding-filter step for eligible creators", async () => {
		stepState = {
			applicability: "pending",
			householdName: "Oak House",
			forwardingAddress: "oak-house@inbox.solenne.life",
			gmailVerification: {
				messageId: "message_1",
				receivedAt: 1_712_300_000_000,
				confirmationUrl:
					"https://mail-settings.google.com/mail/vf-%5BANGjdJ-abc%5D-token",
			},
		};

		renderRoute("/onboarding");

		expect(
			await screen.findByText("Choose how email reaches Solenne"),
		).toBeInTheDocument();
		expect(screen.getByText("Email setup")).toBeInTheDocument();

		vi.mocked(window.scrollTo).mockClear();
		fireEvent.click(screen.getByRole("button", { name: /Set up automation/i }));

		await waitFor(() => {
			expect(window.scrollTo).toHaveBeenCalledWith({
				left: 0,
				top: 0,
				behavior: "auto",
			});
		});
		expect(
			screen.getAllByText("oak-house@inbox.solenne.life").length,
		).toBeGreaterThan(0);
		expect(
			screen.getByRole("link", { name: /Open confirmation link/i }),
		).toBeInTheDocument();
	});

	test("redirects non-creators straight to the inbox", async () => {
		stepState = {
			applicability: "notCreator",
		};

		const router = renderRoute("/onboarding");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/inbox");
		});
	});

	test("reopens the forwarding-filter step from settings after completion", async () => {
		stepState = {
			applicability: "completed",
			householdName: "Oak House",
			forwardingAddress: "oak-house@inbox.solenne.life",
			gmailVerification: null,
		};

		renderRoute("/onboarding?step=forwarding-filter");

		expect(
			await screen.findByText("Automated Gmail forwarding"),
		).toBeInTheDocument();
		expect(
			screen.getAllByText("oak-house@inbox.solenne.life").length,
		).toBeGreaterThan(0);
	});
});
