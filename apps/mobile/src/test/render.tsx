import { type RenderOptions, render } from "@testing-library/react-native";
import type { ReactElement, ReactNode } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
	initialWindowMetrics,
	SafeAreaProvider,
} from "react-native-safe-area-context";

type TestProvidersProps = {
	children: ReactNode;
};

export const TestProviders = ({ children }: TestProvidersProps) => (
	<GestureHandlerRootView style={{ flex: 1 }}>
		<SafeAreaProvider initialMetrics={initialWindowMetrics}>
			{children}
		</SafeAreaProvider>
	</GestureHandlerRootView>
);

const customRender = (
	ui: ReactElement,
	options?: Omit<RenderOptions, "wrapper">,
) => render(ui, { wrapper: TestProviders, ...options });

export * from "@testing-library/react-native";
export { customRender as render };
