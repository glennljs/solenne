import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const queryRefs = {
	currentUser: { name: "currentUser" },
	currentHousehold: { name: "currentHousehold" },
	householdMembers: { name: "householdMembers" },
	inboxBadge: { name: "inboxBadge" },
	pendingInvites: { name: "pendingInvites" },
	notificationPrefs: { name: "notificationPrefs" },
	betaFeedbackPrompt: { name: "betaFeedbackPrompt" },
	emailUsage: { name: "emailUsage" },
	imageUsage: { name: "imageUsage" },
	aiUsage: { name: "aiUsage" },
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

vi.mock("@convex/_generated/api", () => ({
	api: {
		users: {
			getCurrentUser: queryRefs.currentUser,
		},
		households: {
			getCurrentHousehold: queryRefs.currentHousehold,
			updateName: { name: "updateName" },
			updateTimezone: { name: "updateTimezone" },
		},
		household_members: {
			getMembersWithUsers: queryRefs.householdMembers,
			removeMember: { name: "removeMember" },
		},
		inbox: {
			getActionableBadgeCount: queryRefs.inboxBadge,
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
			: mutationMock,
	useAction: () => sendCompleteRegistrationMock,
}));

vi.mock("@/lib/convexQuery", () => ({
	convexQuery: (reference: { name: string }, args?: unknown) => ({
		queryKey: [reference.name, args ?? {}],
		queryFn: async () => {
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
					timezone: "Asia/Singapore",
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

			if (reference === queryRefs.inboxBadge) {
				return {
					count: 0,
					candidateCount: 0,
					overdueCount: 0,
					needsActionCount: 0,
				};
			}

			if (reference === queryRefs.notificationPrefs) {
				return {
					emailEnabled: true,
					digestEnabled: true,
					dueSoonEnabled: true,
					changeSummaryEnabled: true,
					ingestionReceiptEnabled: true,
					assignmentAlertEnabled: true,
					pushEnabled: false,
				};
			}

			if (reference === queryRefs.betaFeedbackPrompt) {
				return { shouldShow: false };
			}

			if (reference === queryRefs.emailUsage) {
				return {
					period: "2026-05",
					completedCount: 0,
					reservedCount: 0,
					cap: 100,
				};
			}

			if (reference === queryRefs.imageUsage) {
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

		if (reference === queryRefs.currentHousehold) {
			return {
				_id: "household_1",
				name: "Oak House",
				timezone: "Asia/Singapore",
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

		if (reference === queryRefs.inboxBadge) {
			return {
				count: 0,
				candidateCount: 0,
				overdueCount: 0,
				needsActionCount: 0,
			};
		}

		if (reference === queryRefs.notificationPrefs) {
			return {
				emailEnabled: true,
				digestEnabled: true,
				dueSoonEnabled: true,
				changeSummaryEnabled: true,
				ingestionReceiptEnabled: true,
				assignmentAlertEnabled: true,
				pushEnabled: false,
			};
		}

		if (reference === queryRefs.betaFeedbackPrompt) {
			return { shouldShow: false };
		}

		if (reference === queryRefs.emailUsage) {
			return {
				period: "2026-05",
				completedCount: 0,
				reservedCount: 0,
				cap: 100,
			};
		}

		if (reference === queryRefs.imageUsage) {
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

const clickHouseholdSettingsButton = async () => {
	const householdButtons = await screen.findAllByRole("button", {
		name: "Household",
	});
	fireEvent.click(householdButtons[0]);
};

describe("settings route", () => {
	beforeEach(() => {
		authState.isLoading = false;
		authState.isAuthenticated = true;
		mutationMock.mockReset();
		reserveCompleteRegistrationMock.mockClear();
		sendCompleteRegistrationMock.mockClear();
	});

	test("opens the invite composer inline from household settings", async () => {
		const router = renderRoute("/settings");

		await clickHouseholdSettingsButton();
		fireEvent.click(
			await screen.findByRole("button", { name: "Invite member" }),
		);

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/settings");
		});
		expect(screen.getByLabelText("Partner's email")).toBeInTheDocument();
	});

	test("shows household timezone in household settings", async () => {
		renderRoute("/settings");

		await clickHouseholdSettingsButton();

		expect(await screen.findByText("Timezone")).toBeInTheDocument();
		expect(screen.getByText(/Singapore/)).toBeInTheDocument();
	});

	test("opens email notifications from the notifications tab", async () => {
		renderRoute("/settings?tab=notifications");

		expect(await screen.findByText("Email notifications")).toBeInTheDocument();
		expect(screen.getByText("Processing receipts")).toBeInTheDocument();
		expect(screen.getByText("Assignment alerts")).toBeInTheDocument();
	});
});
