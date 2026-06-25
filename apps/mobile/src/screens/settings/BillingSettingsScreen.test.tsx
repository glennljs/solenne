import {
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react-native";
import { BillingSettingsScreen } from "./BillingSettingsScreen";

const mockUseQuery = jest.fn();
const mockPreparePurchase = jest.fn(() =>
	Promise.resolve({ appUserId: "rc_u1", offeringId: "default" }),
);
const mockSync = jest.fn(() => Promise.resolve({ status: "trialing" }));
const mockSyncRestored = jest.fn(() =>
	Promise.resolve({ entitlementActive: true }),
);
const mockTrackEvent = jest.fn();

jest.mock("convex/react", () => ({
	useQuery: (ref: string, args: unknown) => mockUseQuery(ref, args),
	useMutation: () => mockPreparePurchase,
	useAction: (ref: string) =>
		ref === "syncRestored" ? mockSyncRestored : mockSync,
}));

jest.mock("@/convex/api", () => ({
	api: {
		households: { getCurrentHousehold: "getCurrentHousehold" },
		users: { getCurrentUser: "getCurrentUser" },
		household_members: { getMembersWithUsers: "getMembersWithUsers" },
		billing: {
			getAccess: "getAccess",
			preparePurchase: "preparePurchase",
			syncCurrentUserBillingState: "sync",
			syncCurrentUserRestoredBillingState: "syncRestored",
		},
		forwarding: { getCurrentHouseholdForwardingInbox: "getForwardingInbox" },
	},
}));

const mockEnsureConfigured = jest.fn((_key: string) => {});
const mockLogIn = jest.fn((_id: string) => Promise.resolve());
const mockGetPackage = jest.fn((_offeringId: string, _period?: string) =>
	Promise.resolve({ identifier: "monthly" }),
);
const mockGetOfferingPackages = jest.fn((_offeringId: string) =>
	Promise.resolve({
		monthly: {
			rcPackage: { identifier: "$rc_monthly" },
			period: "monthly",
			priceString: "$9",
			price: 9,
		},
		annual: {
			rcPackage: { identifier: "$rc_annual" },
			period: "annual",
			priceString: "$90",
			price: 90,
		},
	}),
);
const mockPurchase = jest.fn((_pkg: unknown) => Promise.resolve());
const mockRestore = jest.fn(() => Promise.resolve());
const mockPresentCustomerCenter = jest.fn(() => Promise.resolve());
const mockIsRestoreLinkedElsewhereError = jest.fn((_error?: unknown) => false);

jest.mock("@/lib/revenueCatNative", () => ({
	getRevenueCatIosKey: () => "appl_key",
	ensureRevenueCatConfigured: (key: string) => mockEnsureConfigured(key),
	logInRevenueCat: (id: string) => mockLogIn(id),
	getPackage: (offeringId: string, period?: string) =>
		mockGetPackage(offeringId, period),
	getOfferingPackages: (offeringId: string) =>
		mockGetOfferingPackages(offeringId),
	purchaseTrialPackage: (pkg: unknown) => mockPurchase(pkg),
	restoreRevenueCatPurchases: () => mockRestore(),
	presentCustomerCenter: () => mockPresentCustomerCenter(),
	isUserCancelledError: () => false,
	isRestoreLinkedElsewhereError: (error: unknown) =>
		mockIsRestoreLinkedElsewhereError(error),
	RESTORE_LINKED_ELSEWHERE_MESSAGE:
		"This App Store purchase is linked to another Solenne account. Sign in with that account or contact support.",
	getRevenueCatErrorMessage: () => "Billing could not be updated.",
}));

jest.mock("@/lib/analytics", () => ({
	trackEvent: (...args: unknown[]) => mockTrackEvent(...args),
}));

jest.mock("@/design/primitives", () => {
	const { Pressable, Text } = require("react-native");
	return {
		Button: ({
			children,
			disabled,
			onPress,
		}: {
			children: string;
			disabled?: boolean;
			onPress?: () => void;
		}) => (
			<Pressable disabled={disabled} onPress={onPress}>
				<Text>{children}</Text>
			</Pressable>
		),
		StatusPill: ({ children }: { children: string }) => <Text>{children}</Text>,
	};
});

jest.mock("@expo/vector-icons", () => ({
	Feather: ({ name }: { name: string }) => {
		const { Text } = require("react-native");
		return <Text>{name}</Text>;
	},
}));

const mockOpenBrowser = jest.fn((_url: string) =>
	Promise.resolve({ type: "opened" }),
);
jest.mock("expo-web-browser", () => ({
	openBrowserAsync: (url: string) => mockOpenBrowser(url),
}));

type AccessOverrides = Record<string, unknown>;

const buildAccess = (overrides: AccessOverrides = {}) => ({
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
	...overrides,
});

const setQueries = ({
	access,
	role = "owner",
	forwarding = { status: "pending", forwardingAddress: undefined },
}: {
	access: ReturnType<typeof buildAccess>;
	role?: "owner" | "member";
	forwarding?: Record<string, unknown>;
}) => {
	mockUseQuery.mockImplementation((ref: string) => {
		switch (ref) {
			case "getCurrentHousehold":
				return { _id: "h1", name: "The Bennetts" };
			case "getCurrentUser":
				return { _id: "u1", email: "a@b.com" };
			case "getMembersWithUsers":
				return [{ member: { userId: "u1", role } }];
			case "getAccess":
				return access;
			case "getForwardingInbox":
				return forwarding;
			default:
				return undefined;
		}
	});
};

beforeEach(() => {
	jest.clearAllMocks();
	mockSyncRestored.mockResolvedValue({ entitlementActive: true });
	mockIsRestoreLinkedElsewhereError.mockReturnValue(false);
});

describe("BillingSettingsScreen", () => {
	test("runs the prepare → purchase → sync flow when starting a trial", async () => {
		setQueries({ access: buildAccess() });

		render(<BillingSettingsScreen />);

		expect(screen.getAllByText("No active plan").length).toBeGreaterThan(0);
		const startButton = screen.getByText("Start 14-day free trial");
		fireEvent.press(startButton);

		await waitFor(() => {
			expect(mockPreparePurchase).toHaveBeenCalledWith({ householdId: "h1" });
		});
		expect(mockEnsureConfigured).toHaveBeenCalledWith("appl_key");
		expect(mockLogIn).toHaveBeenCalledWith("rc_u1");
		expect(mockGetPackage).toHaveBeenCalledWith("default", "monthly");
		expect(mockPurchase).toHaveBeenCalledWith({ identifier: "monthly" });
		expect(mockSync).toHaveBeenCalledWith({ householdId: "h1" });
		expect(mockTrackEvent).toHaveBeenCalledWith("billing_checkout_opened", {
			surface: "ios",
			source: "settings",
			plan: "none",
			status: "none",
			period: "monthly",
		});
		expect(mockTrackEvent).toHaveBeenCalledWith("billing_checkout_completed", {
			surface: "ios",
			source: "settings",
			period: "monthly",
			resultingStatus: "trialing",
		});
		// The plan price and what's-included are surfaced.
		expect(screen.getByText("Emails processed")).toBeOnTheScreen();
		await waitFor(() => {
			expect(screen.getByText("Your trial is active.")).toBeOnTheScreen();
		});
	});

	test("opens the native Customer Center and re-syncs", async () => {
		setQueries({
			access: buildAccess({
				plan: "household",
				status: "active",
				entitlementActive: true,
				canActivateForwarding: true,
				canIngestEmail: true,
				canProcessLlm: true,
				managementUrl: "https://manage.example/sub",
			}),
		});

		render(<BillingSettingsScreen />);

		expect(screen.queryByText("Start 14-day free trial")).toBeNull();
		expect(screen.queryByText("Refresh billing status")).toBeNull();
		fireEvent.press(screen.getByText("Manage subscription"));

		await waitFor(() => {
			expect(mockPresentCustomerCenter).toHaveBeenCalled();
		});
		// Native Customer Center is used instead of bouncing to the browser.
		expect(mockOpenBrowser).not.toHaveBeenCalled();
		expect(mockSync).toHaveBeenCalledWith({ householdId: "h1" });
		expect(screen.queryByText("Billing status refreshed.")).toBeNull();
	});

	test("falls back to the management URL in a browser when the Customer Center is unavailable", async () => {
		mockPresentCustomerCenter.mockRejectedValueOnce(new Error("unavailable"));
		setQueries({
			access: buildAccess({
				plan: "household",
				status: "active",
				entitlementActive: true,
				canActivateForwarding: true,
				canIngestEmail: true,
				canProcessLlm: true,
				managementUrl: "https://manage.example/sub",
			}),
		});

		render(<BillingSettingsScreen />);

		fireEvent.press(screen.getByText("Manage subscription"));

		await waitFor(() => {
			expect(mockOpenBrowser).toHaveBeenCalledWith(
				"https://manage.example/sub",
			);
		});
		expect(mockSync).toHaveBeenCalledWith({ householdId: "h1" });
	});

	test("restores purchases for an owner", async () => {
		setQueries({
			access: buildAccess({ status: "expired" }),
		});

		render(<BillingSettingsScreen />);
		fireEvent.press(screen.getByText("Restore purchases"));

		await waitFor(() => {
			expect(mockRestore).toHaveBeenCalled();
		});
		expect(mockLogIn).toHaveBeenCalledWith("u1");
		expect(mockSyncRestored).toHaveBeenCalledWith({ householdId: "h1" });
		expect(mockSync).not.toHaveBeenCalled();
		expect(mockPreparePurchase).not.toHaveBeenCalled();
		expect(mockTrackEvent).toHaveBeenCalledWith("billing_restore_started", {
			surface: "ios",
			source: "settings",
		});
		expect(mockTrackEvent).toHaveBeenCalledWith("billing_restore_completed", {
			surface: "ios",
			source: "settings",
			entitlementActive: true,
			outcome: "restored",
		});
		await waitFor(() => {
			expect(screen.getByText("Purchases restored.")).toBeOnTheScreen();
		});
	});

	test("does not report restore success when no active purchases are found", async () => {
		mockSyncRestored.mockResolvedValueOnce({ entitlementActive: false });
		setQueries({
			access: buildAccess({ status: "expired" }),
		});

		render(<BillingSettingsScreen />);
		fireEvent.press(screen.getByText("Restore purchases"));

		await waitFor(() => {
			expect(
				screen.getByText(
					"No active Solenne purchases were found for this App Store account.",
				),
			).toBeOnTheScreen();
		});
		expect(mockTrackEvent).toHaveBeenCalledWith("billing_restore_completed", {
			surface: "ios",
			source: "settings",
			entitlementActive: false,
			outcome: "none_found",
		});
	});

	test("shows account recovery copy when a restore is linked elsewhere", async () => {
		const restoreError = new Error(
			"This App Store purchase is linked to another Solenne account",
		);
		mockSyncRestored.mockRejectedValueOnce(restoreError);
		mockIsRestoreLinkedElsewhereError.mockReturnValueOnce(true);
		setQueries({
			access: buildAccess({ status: "expired" }),
		});

		render(<BillingSettingsScreen />);
		fireEvent.press(screen.getByText("Restore purchases"));

		await waitFor(() => {
			expect(
				screen.getByText(
					"This App Store purchase is linked to another Solenne account. Sign in with that account or contact support.",
				),
			).toBeOnTheScreen();
		});
		expect(mockTrackEvent).toHaveBeenCalledWith("billing_restore_failed", {
			surface: "ios",
			source: "settings",
			error:
				"This App Store purchase is linked to another Solenne account. Sign in with that account or contact support.",
			outcome: "linked_elsewhere",
		});
	});

	test("offers resubscribe (not a fresh trial) for a lapsed owner", async () => {
		setQueries({ access: buildAccess({ status: "expired" }) });

		render(<BillingSettingsScreen />);

		expect(await screen.findByText("Resubscribe")).toBeOnTheScreen();
		expect(screen.queryByText("Start 14-day free trial")).toBeNull();
	});

	test("shows forwarding as ready while billing enforcement is dark", async () => {
		setQueries({
			access: buildAccess({ enforced: false, canActivateForwarding: false }),
		});

		render(<BillingSettingsScreen />);

		expect(await screen.findByText("Forwarding access")).toBeOnTheScreen();
		expect(screen.getByText("Ready")).toBeOnTheScreen();
		expect(screen.queryByText("Locked")).toBeNull();
	});

	test("hides billing actions and explains for a non-owner", async () => {
		setQueries({ access: buildAccess(), role: "member" });

		render(<BillingSettingsScreen />);

		expect(
			await screen.findByText(/Billing is managed by a household owner/i),
		).toBeOnTheScreen();
		expect(screen.queryByText("Start 14-day free trial")).toBeNull();
		expect(screen.queryByText("Restore purchases")).toBeNull();
		expect(screen.queryByText("Refresh billing status")).toBeNull();
	});

	test("shows web-managed info text instead of Customer Center for web subscribers", async () => {
		setQueries({
			access: buildAccess({
				plan: "household",
				status: "active",
				entitlementActive: true,
				canActivateForwarding: true,
				canIngestEmail: true,
				canProcessLlm: true,
				managedVia: "web",
				managementUrl: "https://billing.stripe.com/session/xxx",
			}),
		});

		render(<BillingSettingsScreen />);

		expect(
			await screen.findByText(/Your subscription is managed on the web/i),
		).toBeOnTheScreen();
		expect(screen.queryByText("Manage subscription")).toBeNull();
		// Customer Center should never be opened for web subscribers.
		expect(mockPresentCustomerCenter).not.toHaveBeenCalled();
	});
});
