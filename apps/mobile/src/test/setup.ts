import "@testing-library/react-native";
import "react-native-gesture-handler/jestSetup";

jest.mock("react-native-reanimated", () =>
	require("react-native-reanimated/mock"),
);

jest.mock("react-native-keyboard-controller", () =>
	require("react-native-keyboard-controller/jest"),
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

jest.mock("expo-web-browser", () => ({
	openBrowserAsync: jest.fn(() => Promise.resolve({ type: "opened" })),
}));

jest.mock("expo-contacts", () => ({
	Contact: {
		presentCreateForm: jest.fn(() => Promise.resolve(true)),
	},
}));

jest.mock("react-native-purchases", () => ({
	__esModule: true,
	default: {
		configure: jest.fn(),
		logIn: jest.fn(() => Promise.resolve({ customerInfo: {}, created: false })),
		logOut: jest.fn(() => Promise.resolve({ customerInfo: {} })),
		getAppUserID: jest.fn(() => Promise.resolve("$RCAnonymousID:test")),
		getOfferings: jest.fn(() => Promise.resolve({ all: {}, current: null })),
		purchasePackage: jest.fn(() => Promise.resolve({ customerInfo: {} })),
		restorePurchases: jest.fn(() => Promise.resolve({})),
		getCustomerInfo: jest.fn(() => Promise.resolve({})),
	},
}));
