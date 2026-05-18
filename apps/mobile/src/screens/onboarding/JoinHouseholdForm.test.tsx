import {
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react-native";
import { JoinHouseholdForm } from "./JoinHouseholdForm";

const mockAcceptInvite = jest.fn();
const mockTrackEvent = jest.fn();

let mockInviteInfo:
	| {
			status: "accepted" | "expired" | "missing" | "pending" | "revoked";
			householdName?: string;
			inviterName?: string;
			role?: "owner" | "member";
			expiresAt?: number;
	  }
	| undefined;

jest.mock("convex/react", () => ({
	useMutation: () => mockAcceptInvite,
	useQuery: () => mockInviteInfo,
}));

jest.mock("@/lib/analytics", () => ({
	trackEvent: (...args: unknown[]) => mockTrackEvent(...args),
}));

jest.mock("@/design/primitives", () => ({
	Badge: ({ children }: { children: string }) => {
		const { Text } = require("react-native");
		return <Text>{children}</Text>;
	},
	Button: ({
		children,
		disabled,
		onPress,
	}: {
		children: string;
		disabled?: boolean;
		onPress?: () => void;
	}) => {
		const { Pressable, Text } = require("react-native");
		return (
			<Pressable
				accessibilityRole="button"
				disabled={disabled}
				onPress={onPress}
			>
				<Text>{children}</Text>
			</Pressable>
		);
	},
	Input: (props: Record<string, unknown>) => {
		const { TextInput } = require("react-native");
		return <TextInput {...props} />;
	},
}));

jest.mock("@expo/vector-icons", () => ({
	Ionicons: ({ name }: { name: string }) => {
		const { Text } = require("react-native");
		return <Text>{name}</Text>;
	},
}));

describe("mobile JoinHouseholdForm", () => {
	beforeEach(() => {
		mockAcceptInvite.mockReset();
		mockTrackEvent.mockReset();
		mockInviteInfo = undefined;
	});

	test("shows invite preview details when a pending invite is loaded", () => {
		mockInviteInfo = {
			status: "pending",
			householdName: "Oak House",
			inviterName: "Alex Owner",
			role: "member",
			expiresAt: 1_711_197_511_111,
		};

		render(<JoinHouseholdForm initialInviteHandoffId="handoff_123" />);

		expect(screen.getByText("Join Oak House")).toBeOnTheScreen();
		expect(screen.getByText("Alex Owner")).toBeOnTheScreen();
		expect(
			screen.getByRole("button", { name: "Join household" }),
		).toBeEnabled();
	});

	test("accepts a pending invite with a trimmed display name", async () => {
		mockInviteInfo = {
			status: "pending",
			householdName: "Oak House",
			inviterName: "Alex Owner",
			role: "member",
		};
		mockAcceptInvite.mockResolvedValue("household_123");

		render(<JoinHouseholdForm initialInviteHandoffId="handoff_123" />);

		fireEvent.changeText(screen.getByPlaceholderText("Jane Smith"), " Taylor ");
		fireEvent.press(screen.getByRole("button", { name: "Join household" }));

		await waitFor(() => {
			expect(mockAcceptInvite).toHaveBeenCalledWith({
				inviteHandoffId: "handoff_123",
				displayName: "Taylor",
			});
		});
		expect(mockTrackEvent).toHaveBeenCalledWith("invite_accepted", {
			householdId: "household_123",
		});
	});

	test("surfaces expired invite state before submit", () => {
		mockInviteInfo = {
			status: "expired",
			householdName: "Oak House",
			inviterName: "Alex Owner",
			role: "member",
		};

		render(<JoinHouseholdForm initialInviteHandoffId="handoff_123" />);

		expect(
			screen.getByText(
				"This invite has expired. Ask the household owner to send a new one.",
			),
		).toBeOnTheScreen();
		expect(
			screen.getByRole("button", { name: "Join household" }),
		).toBeDisabled();
	});

	test("guides users back to email invites when no invite context is present", () => {
		render(<JoinHouseholdForm />);

		expect(screen.getByText("Join from your invite email")).toBeOnTheScreen();
		expect(
			screen.getByText(
				"Ask a household owner to send you a fresh invite email. Manual token entry is not supported.",
			),
		).toBeOnTheScreen();
	});
});
