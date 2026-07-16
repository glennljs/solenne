import { fireEvent, render, screen } from "@testing-library/react-native";
import { CreateHouseholdForm } from "./CreateHouseholdForm";

const mockCreateHousehold = jest.fn();

jest.mock("convex/react", () => ({
	useMutation: () => mockCreateHousehold,
}));

jest.mock("@/lib/analytics", () => ({
	trackEvent: jest.fn(),
}));

jest.mock("@/design/primitives", () => ({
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

jest.mock("@/design/tokens", () => ({
	mixColor: () => "rgba(0, 0, 0, 0)",
	solenneColors: {
		espresso50: "#000",
		surface: "#fff",
		typeDeadline: "#c00",
	},
}));

jest.mock("@expo/vector-icons", () => ({
	Ionicons: ({ name }: { name: string }) => {
		const { Text } = require("react-native");
		return <Text>{name}</Text>;
	},
}));

describe("mobile CreateHouseholdForm", () => {
	beforeEach(() => {
		mockCreateHousehold.mockReset();
	});

	test("applies a suggested name that arrives after mount", () => {
		const { rerender } = render(<CreateHouseholdForm />);

		expect(screen.getByPlaceholderText("Jane Smith")).toHaveProp("value", "");

		rerender(<CreateHouseholdForm suggestedDisplayName="Alex Parent" />);

		expect(screen.getByPlaceholderText("Jane Smith")).toHaveProp(
			"value",
			"Alex Parent",
		);
	});

	test("does not overwrite a display name the user already edited", () => {
		const { rerender } = render(<CreateHouseholdForm />);

		fireEvent.changeText(
			screen.getByPlaceholderText("Jane Smith"),
			"Manual Name",
		);
		rerender(<CreateHouseholdForm suggestedDisplayName="Alex Parent" />);

		expect(screen.getByPlaceholderText("Jane Smith")).toHaveProp(
			"value",
			"Manual Name",
		);
	});

	test("v2 with an SSO name hides the name field and prefills the household name", () => {
		render(
			<CreateHouseholdForm suggestedDisplayName="Alex Parent" variant="v2" />,
		);

		// "Your name" field is hidden — the SSO name backs the display name.
		expect(screen.queryByPlaceholderText("Jane Smith")).toBeNull();
		// Household name is prefilled from the first name.
		expect(screen.getByPlaceholderText("The Smith Family")).toHaveProp(
			"value",
			"Alex's household",
		);
		expect(screen.getByText("Create my family inbox")).toBeTruthy();
	});

	test("v2 without an SSO name still shows both fields", () => {
		render(<CreateHouseholdForm variant="v2" />);

		expect(screen.getByPlaceholderText("Jane Smith")).toHaveProp("value", "");
		expect(screen.getByPlaceholderText("The Smith Family")).toHaveProp(
			"value",
			"",
		);
	});
});
