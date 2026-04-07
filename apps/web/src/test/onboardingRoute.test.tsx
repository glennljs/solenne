import { createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const queryRefs = {
	onboardingStep: { name: "onboardingStep" },
	currentHousehold: { name: "currentHousehold" },
	householdMembers: { name: "householdMembers" },
};

const mutationMock = vi.fn();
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
				confirmationCode?: string;
				confirmationUrl?: string;
			} | null;
	  }
	| undefined;

vi.mock("@convex/_generated/api", () => ({
	api: {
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
	},
}));

vi.mock("convex/react", () => ({
	useConvexAuth: () => authState,
	useMutation: () => mutationMock,
	useQuery: (reference: { name: string }) => {
		if (reference === queryRefs.onboardingStep) {
			return stepState;
		}
		if (reference === queryRefs.currentHousehold) {
			return { _id: "household_1", name: "Oak House" };
		}
		if (reference === queryRefs.householdMembers) {
			return [];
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

vi.mock("../components/GmailConnectionFeedbackBanner", () => ({
	GmailConnectionFeedbackBanner: () => null,
}));

vi.mock("../components/routes/dashboard/HouseholdSection", () => ({
	HouseholdSection: () => <div>Household section</div>,
}));

vi.mock("../components/routes/dashboard/InvitePartnerSection", () => ({
	InvitePartnerSection: () => <div>Invite partner section</div>,
}));

vi.mock("../components/routes/dashboard/CandidateReviewSection", () => ({
	CandidateReviewSection: () => <div>Candidate review section</div>,
}));

vi.mock("../components/routes/dashboard/ItemsList", () => ({
	ItemsList: () => <div>Items list</div>,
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

describe("onboarding route", () => {
	beforeEach(() => {
		authState.isLoading = false;
		authState.isAuthenticated = true;
		mutationMock.mockReset();
		stepState = undefined;
	});

	test("renders the create-or-join onboarding screen when no household exists", async () => {
		stepState = {
			applicability: "noHousehold",
		};

		renderRoute("/onboarding");

		expect(
			await screen.findByText("Set up your household"),
		).toBeInTheDocument();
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
				confirmationCode: "123456",
			},
		};

		renderRoute("/onboarding");

		expect(
			await screen.findByText(
				"Route school email into Solenne before you open the dashboard.",
			),
		).toBeInTheDocument();
		expect(
			screen.getByText("oak-house@inbox.solenne.life"),
		).toBeInTheDocument();
		expect(screen.getByText("123456")).toBeInTheDocument();
	});

	test("redirects non-creators straight to the dashboard", async () => {
		stepState = {
			applicability: "notCreator",
		};

		const router = renderRoute("/onboarding");

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/dashboard");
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
			await screen.findByText(
				"Route school email into Solenne before you open the dashboard.",
			),
		).toBeInTheDocument();
		expect(
			screen.getByText("oak-house@inbox.solenne.life"),
		).toBeInTheDocument();
	});
});
