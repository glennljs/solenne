import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const queryRefs = {
	currentUser: { name: "currentUser" },
	currentHousehold: { name: "currentHousehold" },
	householdMembers: { name: "householdMembers" },
	forwardingInbox: { name: "forwardingInbox" },
	inboxBadge: { name: "inboxBadge" },
	pendingInvites: { name: "pendingInvites" },
	candidates: { name: "candidates" },
	items: { name: "items" },
	itemsByDateRange: { name: "itemsByDateRange" },
	notificationPrefs: { name: "notificationPrefs" },
	betaFeedbackPrompt: { name: "betaFeedbackPrompt" },
	billingAccess: { name: "billingAccess" },
	emailUsage: { name: "emailUsage" },
	imageUsage: { name: "imageUsage" },
	aiUsage: { name: "aiUsage" },
};
const prefetchQueryCalls: string[] = [];

const authState = {
	isLoading: false,
	isAuthenticated: true,
};
const shellQueryState = {
	inboxBadgeCount: 0,
};
const reserveCompleteRegistrationMock = vi.fn(async () => ({
	eligible: false,
	reason: "start_gate_missing",
}));
const sendCompleteRegistrationMock = vi.fn(async () => ({
	sent: false,
	reason: "missing_env",
}));

vi.mock("@convex/_generated/api", () => ({
	api: {
		auth: {
			getPasswordCapabilities: { name: "getPasswordCapabilities" },
			changePassword: { name: "changePassword" },
		},
		users: {
			getCurrentUser: queryRefs.currentUser,
		},
		households: {
			getCurrentHousehold: queryRefs.currentHousehold,
		},
		household_members: {
			getMembersWithUsers: queryRefs.householdMembers,
		},
		forwarding: {
			getCurrentHouseholdForwardingInbox: queryRefs.forwardingInbox,
		},
		billing: {
			getAccess: queryRefs.billingAccess,
		},
		inbox: {
			getActionableBadgeCount: queryRefs.inboxBadge,
		},
		invites: {
			listPendingInvites: queryRefs.pendingInvites,
		},
		ingestion: {
			listCandidatesByHousehold: queryRefs.candidates,
		},
		items: {
			listByHousehold: queryRefs.items,
			listByHouseholdAndDateRange: queryRefs.itemsByDateRange,
		},
		notifications: {
			getCurrentPreferences: queryRefs.notificationPrefs,
			updateCurrentPreferences: { name: "updateCurrentPreferences" },
		},
		betaFeedback: {
			getBetaFeedbackPrompt: queryRefs.betaFeedbackPrompt,
			submitBetaFeedback: { name: "submitBetaFeedback" },
			dismissBetaFeedbackPrompt: { name: "dismissBetaFeedbackPrompt" },
		},
		email_usage: {
			getHouseholdEmailUsage: queryRefs.emailUsage,
		},
		image_usage: {
			getHouseholdImageUsage: queryRefs.imageUsage,
		},
		ai_usage: {
			getHouseholdAiUsage: queryRefs.aiUsage,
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
			: vi.fn(),
	useAction: () => sendCompleteRegistrationMock,
}));

vi.mock("@/lib/convexQuery", () => ({
	convexQuery: (reference: { name: string }, args?: unknown) => ({
		queryKey: [reference.name, args ?? {}],
		queryFn: async () => {
			prefetchQueryCalls.push(reference.name);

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

			if (reference === queryRefs.forwardingInbox) {
				return {
					status: "active",
					forwardingAddress: "forward@example.com",
				};
			}

			if (reference === queryRefs.inboxBadge) {
				return {
					count: shellQueryState.inboxBadgeCount,
					candidateCount: shellQueryState.inboxBadgeCount,
					overdueCount: 0,
					needsActionCount: 0,
				};
			}

			if (reference === queryRefs.pendingInvites) {
				return [];
			}

			if (
				reference === queryRefs.candidates ||
				reference === queryRefs.items ||
				reference === queryRefs.itemsByDateRange
			) {
				return [];
			}

			if (reference === queryRefs.notificationPrefs) {
				return {
					emailEnabled: true,
					digestEnabled: true,
					dueSoonEnabled: true,
					reminderHour: 8,
					ingestionReceiptEnabled: true,
					assignmentAlertEnabled: true,
					pushEnabled: false,
				};
			}

			if (reference === queryRefs.betaFeedbackPrompt) {
				return { shouldShow: false };
			}

			if (reference === queryRefs.billingAccess) {
				return {
					planVersion: 1,
					plan: "none",
					status: "none",
					source: "revenuecat",
					entitlementActive: false,
					caps: { email: 250, image: 75, ai: 250 },
					partnerInvite: false,
					enforced: true,
					canIngestEmail: false,
					canProcessLlm: false,
				};
			}

			if (
				reference === queryRefs.emailUsage ||
				reference === queryRefs.imageUsage
			) {
				return {
					period: "2026-05",
					completedCount: 0,
					reservedCount: 0,
					cap: 100,
				};
			}

			if (reference === queryRefs.aiUsage) {
				return {
					householdId: "household_1",
					period: "2026-05",
					completedUnits: 0,
					reservedUnits: 0,
					remainingUnits: 100,
					cap: 100,
				};
			}

			return undefined;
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

		if (reference === queryRefs.inboxBadge) {
			return {
				count: shellQueryState.inboxBadgeCount,
				candidateCount: shellQueryState.inboxBadgeCount,
				overdueCount: 0,
				needsActionCount: 0,
			};
		}

		if (reference === queryRefs.notificationPrefs) {
			return {
				emailEnabled: true,
				digestEnabled: true,
				dueSoonEnabled: true,
				reminderHour: 8,
				ingestionReceiptEnabled: true,
				assignmentAlertEnabled: true,
				pushEnabled: false,
			};
		}

		if (reference === queryRefs.betaFeedbackPrompt) {
			return { shouldShow: false };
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

describe("signed-in shell routes", () => {
	beforeEach(() => {
		authState.isLoading = false;
		authState.isAuthenticated = true;
		shellQueryState.inboxBadgeCount = 0;
		prefetchQueryCalls.length = 0;
		reserveCompleteRegistrationMock.mockClear();
		sendCompleteRegistrationMock.mockClear();
	});

	test("renders the operational inbox as the signed-in landing surface", async () => {
		renderRoute("/inbox");

		expect(
			await screen.findByText("Operational inbox page"),
		).toBeInTheDocument();
		expect(
			screen.getAllByRole("link", { name: "Inbox" }).length,
		).toBeGreaterThan(0);
		expect(screen.queryByText("1")).not.toBeInTheDocument();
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

	test("renders inbox badge counts in desktop and mobile shell navigation", async () => {
		shellQueryState.inboxBadgeCount = 7;
		renderRoute("/inbox");

		expect(
			await screen.findByText("Operational inbox page"),
		).toBeInTheDocument();
		expect(screen.getAllByRole("link", { name: "Inbox" })).toHaveLength(1);
		expect(screen.getAllByText("7")).toHaveLength(1);

		fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));

		expect(screen.getAllByRole("link", { name: "Inbox" })).toHaveLength(2);
		expect(screen.getAllByText("7")).toHaveLength(2);
		expect(
			screen
				.getAllByRole("link", { name: /Ask Sol/ })
				.some(
					(link) => link.getAttribute("data-tour-id") === "tour-nav-ask-mobile",
				),
		).toBe(true);
		expect(
			screen
				.getAllByRole("link", { name: "Calendar" })
				.some(
					(link) =>
						link.getAttribute("data-tour-id") === "tour-nav-calendar-mobile",
				),
		).toBe(true);
	});

	test("preloads settings data on settings navigation intent", async () => {
		renderRoute("/inbox");

		const settingsLinks = await screen.findAllByRole("link", {
			name: "Settings",
		});
		fireEvent.mouseEnter(settingsLinks[0]);

		await waitFor(() => {
			expect(prefetchQueryCalls).toEqual(
				expect.arrayContaining([
					"currentUser",
					"currentHousehold",
					"householdMembers",
					"forwardingInbox",
					"billingAccess",
					"pendingInvites",
					"emailUsage",
					"imageUsage",
					"aiUsage",
				]),
			);
		});
	});
});
