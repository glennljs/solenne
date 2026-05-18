import "@testing-library/react-native";
import "react-native-gesture-handler/jestSetup";

jest.mock("react-native-reanimated", () =>
	require("react-native-reanimated/mock"),
);

jest.mock("expo-font", () => ({
	isLoaded: jest.fn(() => true),
	loadAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock("expo-haptics", () => ({
	impactAsync: jest.fn(() => Promise.resolve()),
	notificationAsync: jest.fn(() => Promise.resolve()),
	selectionAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock("expo-secure-store", () => ({
	getItemAsync: jest.fn(() => Promise.resolve(null)),
	setItemAsync: jest.fn(() => Promise.resolve()),
	deleteItemAsync: jest.fn(() => Promise.resolve()),
}));
