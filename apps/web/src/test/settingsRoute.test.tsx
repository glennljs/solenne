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
	forwardingInbox: { name: "forwardingInbox" },
	billingAccess: { name: "billingAccess" },
	emailUsage: { name: "emailUsage" },
	imageUsage: { name: "imageUsage" },
	aiUsage: { name: "aiUsage" },
};

const mutationMock = vi.fn();
const preparePurchaseMock = vi.fn();
const syncBillingStateMock = vi.fn();
const purchaseMock = vi.fn();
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
let currentMemberRole: "owner" | "member" = "owner";
let forwardingInboxState: {
	status: "active" | "error";
	sourceId: string;
	forwardingAddress: string;
	lastReceivedAt?: number;
} | null = null;
type BillingAccessState = {
	planVersion: number;
	plan: "household" | "comp" | "none";
	status: "trialing" | "active" | "in_grace" | "expired" | "canceled" | "none";
	source: "revenuecat" | "manual_comp";
	entitlementActive: boolean;
	caps: {
		email: "unlimited" | number;
		image: "unlimited" | number;
		ai: "unlimited" | number;
	};
	partnerInvite: boolean;
	enforced: boolean;
	canActivateForwarding: boolean;
	canIngestEmail: boolean;
	canProcessLlm: boolean;
	trialEndsAt?: number;
	currentPeriodEnd?: number;
	willRenew?: boolean;
	managementUrl?: string;
};
let billingAccessState: BillingAccessState = {
	planVersion: 1,
	plan: "none",
	status: "none",
	source: "revenuecat",
	entitlementActive: false,
	caps: { email: 250, image: 75, ai: 250 },
	partnerInvite: false,
	enforced: true,
	canActivateForwarding: false,
	canIngestEmail: false,
	canProcessLlm: false,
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
			getCurrentHouseholdForwardingInbox: queryRefs.forwardingInbox,
		},
		billing: {
			getAccess: queryRefs.billingAccess,
			preparePurchase: { name: "preparePurchase" },
			syncCurrentUserBillingState: { name: "syncBillingState" },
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
		reference?.name === "preparePurchase"
			? preparePurchaseMock
			: reference?.name === "reserveCompleteRegistration"
				? reserveCompleteRegistrationMock
				: mutationMock,
	useAction: (reference: { name?: string }) =>
		reference?.name === "syncBillingState"
			? syncBillingStateMock
			: sendCompleteRegistrationMock,
}));

vi.mock("../lib/revenueCatWeb", () => ({
	ensureRevenueCatPurchases: vi.fn(() => ({
		getOfferings: vi.fn(async () => ({
			all: {
				default: {
					monthly: { identifier: "$rc_monthly" },
					availablePackages: [{ identifier: "$rc_monthly" }],
				},
			},
			current: null,
		})),
		purchase: purchaseMock,
		preload: vi.fn(async () => undefined),
		close: vi.fn(),
	})),
	getMonthlyPackage: vi.fn(async () => ({ identifier: "$rc_monthly" })),
	getRevenueCatErrorMessage: (error: unknown) =>
		error instanceof Error ? error.message : "Billing failed.",
	getRevenueCatWebBillingKey: () => "web_test_key",
	isRevenueCatUserCancelledError: () => false,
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
							role: currentMemberRole,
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

			if (reference === queryRefs.forwardingInbox) {
				return forwardingInboxState;
			}

			if (reference === queryRefs.billingAccess) {
				return billingAccessState;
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
						role: currentMemberRole,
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

		if (reference === queryRefs.forwardingInbox) {
			return forwardingInboxState;
		}

		if (reference === queryRefs.billingAccess) {
			return billingAccessState;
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
		currentMemberRole = "owner";
		forwardingInboxState = null;
		billingAccessState = {
			planVersion: 1,
			plan: "none",
			status: "none",
			source: "revenuecat",
			entitlementActive: false,
			caps: { email: 250, image: 75, ai: 250 },
			partnerInvite: false,
			enforced: true,
			canActivateForwarding: false,
			canIngestEmail: false,
			canProcessLlm: false,
		};
		mutationMock.mockReset();
		preparePurchaseMock.mockReset();
		preparePurchaseMock.mockResolvedValue({
			appUserId: "user_1",
			offeringId: "default",
		});
		syncBillingStateMock.mockReset();
		syncBillingStateMock.mockResolvedValue(billingAccessState);
		purchaseMock.mockReset();
		purchaseMock.mockResolvedValue({ customerInfo: {} });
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

	test("shows unpaid billing gates in the billing tab", async () => {
		renderRoute("/settings?tab=billing");

		expect(await screen.findAllByText("No active plan")).not.toHaveLength(0);
		expect(
			screen.getByText(
				"Start a 14-day trial to activate forwarding, email processing, and AI assistance.",
			),
		).toBeInTheDocument();
		expect(
			screen.getByText(
				"Forwarding is locked until this household has trial, paid, or comp access.",
			),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: /start 14-day trial/i }),
		).toBeInTheDocument();
	});

	test("shows owner-only billing copy to members", async () => {
		currentMemberRole = "member";
		renderRoute("/settings?tab=billing");

		expect(
			await screen.findByText(/Only a household owner can manage billing/i),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: /start 14-day trial/i }),
		).not.toBeInTheDocument();
	});

	test("hides annual plan switching during trialing", async () => {
		billingAccessState = {
			...billingAccessState,
			plan: "household",
			status: "trialing",
			entitlementActive: true,
			partnerInvite: true,
			canActivateForwarding: true,
			canIngestEmail: true,
			canProcessLlm: true,
			trialEndsAt: Date.UTC(2026, 5, 15),
		};
		renderRoute("/settings?tab=billing");

		expect(await screen.findAllByText("Trialing")).not.toHaveLength(0);
		expect(
			screen.getByText(
				"Annual switching is hidden during trial. Monthly conversion happens first.",
			),
		).toBeInTheDocument();
		expect(screen.getByText("Hidden")).toBeInTheDocument();
	});

	test("shows forwarding as ready while billing enforcement is dark", async () => {
		billingAccessState = {
			...billingAccessState,
			enforced: false,
			canActivateForwarding: false,
		};
		renderRoute("/settings?tab=billing");

		expect(await screen.findByText("Forwarding access")).toBeInTheDocument();
		expect(screen.getByText("Ready")).toBeInTheDocument();
		expect(
			screen.getByText("Forwarding can be activated for this household."),
		).toBeInTheDocument();
		expect(screen.queryByText("Locked")).not.toBeInTheDocument();
	});

	test.each([
		"expired",
		"canceled",
	] as const)(
		"offers resubscribe (not a fresh trial) for %s access",
		async (status) => {
			billingAccessState = {
				...billingAccessState,
				status,
				managementUrl: "https://pay.example.test/manage",
				currentPeriodEnd: Date.UTC(2026, 5, 15),
			};
			renderRoute("/settings?tab=billing");

			expect(
				await screen.findByRole("button", { name: /manage subscription/i }),
			).toBeInTheDocument();
			// A lapsed owner can re-subscribe through the same checkout, but it is
			// not framed as a new free trial.
			expect(
				screen.getByRole("button", { name: /resubscribe/i }),
			).toBeInTheDocument();
			expect(
				screen.queryByRole("button", { name: /start 14-day trial/i }),
			).not.toBeInTheDocument();
		},
	);

	test("starts checkout only after prepare purchase succeeds", async () => {
		const order: string[] = [];
		preparePurchaseMock.mockImplementation(async () => {
			order.push("prepare");
			return { appUserId: "user_1", offeringId: "default" };
		});
		purchaseMock.mockImplementation(async () => {
			order.push("purchase");
			return { customerInfo: {} };
		});
		syncBillingStateMock.mockImplementation(async () => {
			order.push("sync");
			return billingAccessState;
		});
		renderRoute("/settings?tab=billing");

		fireEvent.click(
			await screen.findByRole("button", { name: /start 14-day trial/i }),
		);

		await waitFor(() => {
			expect(purchaseMock).toHaveBeenCalledTimes(1);
		});
		expect(preparePurchaseMock).toHaveBeenCalledWith({
			householdId: "household_1",
		});
		expect(syncBillingStateMock).toHaveBeenCalledWith({
			householdId: "household_1",
		});
		expect(order).toEqual(["prepare", "purchase", "sync"]);
	});

	test("refreshes billing after returning from Customer Center without a window handle", async () => {
		billingAccessState = {
			...billingAccessState,
			plan: "household",
			status: "active",
			entitlementActive: true,
			partnerInvite: true,
			canActivateForwarding: true,
			canIngestEmail: true,
			canProcessLlm: true,
			currentPeriodEnd: Date.UTC(2026, 5, 15),
			managementUrl: "https://pay.example.test/manage",
		};
		const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
		renderRoute("/settings?tab=billing");

		fireEvent.click(
			await screen.findByRole("button", { name: /manage subscription/i }),
		);
		expect(openSpy).toHaveBeenCalledWith(
			"https://pay.example.test/manage",
			"_blank",
			"noopener,noreferrer",
		);
		expect(syncBillingStateMock).not.toHaveBeenCalled();

		window.dispatchEvent(new Event("focus"));

		await waitFor(() => {
			expect(syncBillingStateMock).toHaveBeenCalledWith({
				householdId: "household_1",
			});
		});
		openSpy.mockRestore();
	});
});
