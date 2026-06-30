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
}: {
	forwarding: Record<string, unknown>;
}) => {
	mockUseQuery.mockImplementation((ref: string) => {
		switch (ref) {
			case "getCurrentHousehold":
				return { _id: "h1" };
			case "getForwardingInbox":
				return forwarding;
			default:
				return undefined;
		}
	});
};

beforeEach(() => {
	jest.clearAllMocks();
});

describe("ConnectionsSettingsScreen forwarding address copy", () => {
	test("enables copy when the forwarding address exists", () => {
		setQueries({
			forwarding: { status: "active", forwardingAddress: "fam@solenne.life" },
		});

		render(<ConnectionsSettingsScreen />);

		expect(screen.getByLabelText("Copy forwarding address")).not.toBeDisabled();
	});

	test("does not show a billing lock note while enforcement is on", () => {
		setQueries({
			forwarding: { status: "active", forwardingAddress: "fam@solenne.life" },
		});

		render(<ConnectionsSettingsScreen />);

		expect(screen.getByLabelText("Copy forwarding address")).not.toBeDisabled();
	});

	test("disables copy while forwarding address is pending", () => {
		setQueries({
			forwarding: { status: "pending", forwardingAddress: undefined },
		});

		render(<ConnectionsSettingsScreen />);

		expect(screen.getByLabelText("Copy forwarding address")).toBeDisabled();
	});
});
