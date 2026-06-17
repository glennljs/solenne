import { render, screen } from "@testing-library/react-native";
import { ConnectionsSettingsScreen } from "./ConnectionsSettingsScreen";

const mockUseQuery = jest.fn();

jest.mock("convex/react", () => ({
	useQuery: (ref: string, args: unknown) => mockUseQuery(ref, args),
}));

jest.mock("@/convex/api", () => ({
	api: {
		households: { getCurrentHousehold: "getCurrentHousehold" },
		forwarding: { getCurrentHouseholdForwardingInbox: "getForwardingInbox" },
		billing: { getAccess: "getAccess" },
		email_usage: { getHouseholdEmailUsage: "emailUsage" },
		image_usage: { getHouseholdImageUsage: "imageUsage" },
		ai_usage: { getHouseholdAiUsage: "aiUsage" },
	},
}));

jest.mock("expo-router", () => ({
	useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("@/lib/analytics", () => ({ trackEvent: jest.fn() }));

jest.mock("@/design/primitives", () => {
	const { Text } = require("react-native");
	return {
		StatusPill: ({ children }: { children: string }) => <Text>{children}</Text>,
	};
});

jest.mock("@expo/vector-icons", () => ({
	Feather: ({ name }: { name: string }) => {
		const { Text } = require("react-native");
		return <Text>{name}</Text>;
	},
}));

jest.mock("expo-clipboard", () => ({
	setStringAsync: jest.fn(() => Promise.resolve()),
}));

const setQueries = ({
	forwarding,
	canActivateForwarding,
	enforced = true,
	accessLoading = false,
}: {
	forwarding: Record<string, unknown>;
	canActivateForwarding: boolean;
	enforced?: boolean;
	accessLoading?: boolean;
}) => {
	mockUseQuery.mockImplementation((ref: string) => {
		switch (ref) {
			case "getCurrentHousehold":
				return { _id: "h1" };
			case "getForwardingInbox":
				return forwarding;
			case "getAccess":
				if (accessLoading) return undefined;
				return { canActivateForwarding, enforced };
			default:
				return undefined;
		}
	});
};

beforeEach(() => {
	jest.clearAllMocks();
});

describe("ConnectionsSettingsScreen forwarding gate", () => {
	test("disables copy and shows a lock note when enforcement is on and access is denied", () => {
		setQueries({
			forwarding: { status: "active", forwardingAddress: "fam@solenne.life" },
			canActivateForwarding: false,
			enforced: true,
		});

		render(<ConnectionsSettingsScreen />);

		expect(screen.getByLabelText("Copy forwarding address")).toBeDisabled();
		expect(
			screen.getByText(/Forwarding is locked until this household/i),
		).toBeOnTheScreen();
	});

	test("keeps copy enabled while billing is dark even without entitlement", () => {
		setQueries({
			forwarding: { status: "active", forwardingAddress: "fam@solenne.life" },
			canActivateForwarding: false,
			enforced: false,
		});

		render(<ConnectionsSettingsScreen />);

		expect(screen.getByLabelText("Copy forwarding address")).not.toBeDisabled();
		expect(
			screen.queryByText(/Forwarding is locked until this household/i),
		).toBeNull();
	});

	test("enables copy and hides the lock note when access is granted", () => {
		setQueries({
			forwarding: { status: "active", forwardingAddress: "fam@solenne.life" },
			canActivateForwarding: true,
		});

		render(<ConnectionsSettingsScreen />);

		expect(screen.getByLabelText("Copy forwarding address")).not.toBeDisabled();
		expect(
			screen.queryByText(/Forwarding is locked until this household/i),
		).toBeNull();
	});

	test("keeps copy disabled until billing access has loaded", () => {
		setQueries({
			forwarding: { status: "active", forwardingAddress: "fam@solenne.life" },
			canActivateForwarding: false,
			accessLoading: true,
		});

		render(<ConnectionsSettingsScreen />);

		expect(screen.getByLabelText("Copy forwarding address")).toBeDisabled();
		expect(
			screen.queryByText(/Forwarding is locked until this household/i),
		).toBeNull();
	});
});
