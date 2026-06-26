import {
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react-native";
import { Platform } from "react-native";
import { PaywallStep } from "./PaywallStep";

const mockPrepare = jest.fn(() =>
	Promise.resolve({ appUserId: "rc_u1", offeringId: "default" }),
);
const mockMarkSeen = jest.fn(() => Promise.resolve(null));
const mockSync = jest.fn(() => Promise.resolve({ status: "trialing" }));
const mockTrackEvent = jest.fn();

jest.mock("convex/react", () => ({
	useMutation: (ref: string) =>
		ref === "markOnboardingPaywallSeen" ? mockMarkSeen : mockPrepare,
	useAction: () => mockSync,
}));

jest.mock("@/convex/api", () => ({
	api: {
		billing: {
			preparePurchase: "preparePurchase",
			syncCurrentUserBillingState: "sync",
		},
		users: { markOnboardingPaywallSeen: "markOnboardingPaywallSeen" },
	},
}));

const mockPresentPaywall = jest.fn(() => Promise.resolve("PURCHASED"));
const mockEnsureConfigured = jest.fn();
const mockLogIn = jest.fn((_appUserId: string) => Promise.resolve());

jest.mock("@/lib/revenueCatNative", () => ({
	getRevenueCatIosKey: () => "appl_key",
	ensureRevenueCatConfigured: (key: string) => mockEnsureConfigured(key),
	logInRevenueCat: (appUserId: string) => mockLogIn(appUserId),
	presentTrialPaywall: () => mockPresentPaywall(),
	getRevenueCatErrorMessage: () => "Billing could not be started.",
	PAYWALL_RESULT: {
		NOT_PRESENTED: "NOT_PRESENTED",
		ERROR: "ERROR",
		CANCELLED: "CANCELLED",
		PURCHASED: "PURCHASED",
		RESTORED: "RESTORED",
	},
}));

jest.mock("@/lib/analytics", () => ({
	trackEvent: (...args: unknown[]) => mockTrackEvent(...args),
}));

jest.mock("@/lib/billingPlan", () => ({ TRIAL_LENGTH_DAYS: 14 }));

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
	};
});

jest.mock("@/design/tokens", () => ({
	mixColor: () => "#000000",
	solenneColors: { sage: "#000", sageDark: "#000", espresso: "#000" },
}));

jest.mock("@/design/fonts", () => ({
	fontFamilies: { displayBold: "DisplayBold" },
}));

jest.mock("@expo/vector-icons", () => ({
	Feather: ({ name }: { name: string }) => {
		const { Text } = require("react-native");
		return <Text>{name}</Text>;
	},
}));

jest.mock("react-native-safe-area-context", () => ({
	useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const HOUSEHOLD_ID = "household_1" as never;

beforeEach(() => {
	jest.clearAllMocks();
	Platform.OS = "ios";
	mockPresentPaywall.mockResolvedValue("PURCHASED");
});

describe("PaywallStep", () => {
	test("tapping Maybe later records the paywall as seen", async () => {
		render(<PaywallStep householdId={HOUSEHOLD_ID} />);

		fireEvent.press(screen.getByText("Maybe later"));

		await waitFor(() => expect(mockMarkSeen).toHaveBeenCalledTimes(1));
		expect(mockPrepare).not.toHaveBeenCalled();
		expect(mockTrackEvent).toHaveBeenCalledWith("onboarding_paywall_skipped", {
			surface: "ios",
		});
	});

	test("starting the trial presents the paywall, syncs, and marks it seen on purchase", async () => {
		render(<PaywallStep householdId={HOUSEHOLD_ID} />);

		fireEvent.press(screen.getByText("Start 14-day free trial"));

		await waitFor(() => expect(mockMarkSeen).toHaveBeenCalledTimes(1));
		expect(mockPrepare).toHaveBeenCalledWith({ householdId: HOUSEHOLD_ID });
		expect(mockLogIn).toHaveBeenCalledWith("rc_u1");
		expect(mockPresentPaywall).toHaveBeenCalledTimes(1);
		expect(mockSync).toHaveBeenCalledWith({ householdId: HOUSEHOLD_ID });
		expect(mockTrackEvent).toHaveBeenCalledWith("billing_checkout_completed", {
			surface: "ios",
			source: "onboarding",
			resultingStatus: "trialing",
		});
	});

	test("a cancelled paywall keeps the user on the step without marking it seen", async () => {
		mockPresentPaywall.mockResolvedValueOnce("CANCELLED");
		render(<PaywallStep householdId={HOUSEHOLD_ID} />);

		fireEvent.press(screen.getByText("Start 14-day free trial"));

		await waitFor(() => expect(mockPresentPaywall).toHaveBeenCalledTimes(1));
		expect(mockMarkSeen).not.toHaveBeenCalled();
		expect(mockSync).not.toHaveBeenCalled();
	});

	test("renders a Continue button (no purchase) when purchases are unavailable", async () => {
		Platform.OS = "android";
		render(<PaywallStep householdId={HOUSEHOLD_ID} />);

		expect(screen.queryByText("Start 14-day free trial")).toBeNull();
		fireEvent.press(screen.getByText("Continue"));

		await waitFor(() => expect(mockMarkSeen).toHaveBeenCalledTimes(1));
		expect(mockPrepare).not.toHaveBeenCalled();
	});
});
