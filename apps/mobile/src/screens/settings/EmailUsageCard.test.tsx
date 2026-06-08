import { render, screen } from "@testing-library/react-native";
import { EmailUsageCard } from "./EmailUsageCard";

const mockUseQuery = jest.fn();

jest.mock("convex/react", () => ({
	useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

jest.mock("@/convex/api", () => ({
	api: {
		email_usage: {
			getHouseholdEmailUsage: "emailUsage",
		},
		image_usage: {
			getHouseholdImageUsage: "imageUsage",
		},
		ai_usage: {
			getHouseholdAiUsage: "aiUsage",
		},
	},
}));

jest.mock("@expo/vector-icons", () => ({
	Feather: ({ name }: { name: string }) => {
		const { Text } = require("react-native");
		return <Text>{name}</Text>;
	},
}));

describe("EmailUsageCard", () => {
	beforeEach(() => {
		mockUseQuery.mockReset();
	});

	test("renders unlimited email usage and finite image usage without dropping in-progress counts", () => {
		mockUseQuery
			.mockReturnValueOnce({
				householdId: "household_123",
				period: "2026-05",
				cap: "unlimited",
				completedCount: 3,
				reservedCount: 2,
				remainingCount: "unlimited",
			})
			.mockReturnValueOnce({
				householdId: "household_123",
				period: "2026-05",
				cap: 10,
				completedCount: 8,
				reservedCount: 1,
				remainingCount: 1,
			})
			.mockReturnValueOnce({
				householdId: "household_123",
				period: "2026-05",
				cap: 50,
				completedUnits: 12,
				reservedUnits: 0,
				remainingUnits: 38,
			});

		render(<EmailUsageCard householdId={"household_123" as never} />);

		expect(screen.getByText("USAGE")).toBeOnTheScreen();
		expect(screen.getByText("Unlimited")).toBeOnTheScreen();
		expect(screen.getByText("emails processed")).toBeOnTheScreen();
		expect(screen.getByText("of 10 images")).toBeOnTheScreen();
		expect(screen.getByText("of 50 requests")).toBeOnTheScreen();
		expect(screen.getByText("90% used")).toBeOnTheScreen();
		expect(screen.getByText("1 left")).toBeOnTheScreen();
		expect(screen.getByText("2 in progress")).toBeOnTheScreen();
		expect(screen.getByText("1 in progress")).toBeOnTheScreen();
	});

	test("waits for both usage queries before rendering", () => {
		mockUseQuery
			.mockReturnValueOnce({
				householdId: "household_123",
				period: "2026-05",
				cap: "unlimited",
				completedCount: 0,
				reservedCount: 0,
				remainingCount: "unlimited",
			})
			.mockReturnValueOnce(undefined);

		render(<EmailUsageCard householdId={"household_123" as never} />);

		expect(screen.queryByText("USAGE")).toBeNull();
	});
});
