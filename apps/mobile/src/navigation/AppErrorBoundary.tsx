import type { ErrorInfo, ReactNode } from "react";
import { Component } from "react";
import { Pressable, Text, View } from "react-native";

import { log } from "@/lib/logger";

type AppErrorBoundaryProps = {
	children: ReactNode;
};

type AppErrorBoundaryState = {
	hasError: boolean;
};

export class AppErrorBoundary extends Component<
	AppErrorBoundaryProps,
	AppErrorBoundaryState
> {
	state: AppErrorBoundaryState = { hasError: false };

	static getDerivedStateFromError(): AppErrorBoundaryState {
		return { hasError: true };
	}

	componentDidCatch(error: Error, info: ErrorInfo): void {
		log.error("App render failed", {
			componentStack: info.componentStack,
			error,
		});
	}

	handleRetry = () => {
		this.setState({ hasError: false });
	};

	render() {
		if (!this.state.hasError) {
			return this.props.children;
		}

		return (
			<View className="bg-cream flex-1 justify-center px-7">
				<Text className="text-sage-dark font-mono-medium mb-[14px] text-[12px] uppercase tracking-[1.6px]">
					Solenne mobile
				</Text>
				<Text className="text-espresso font-display mb-4 text-[30px] leading-[36px]">
					Something went wrong.
				</Text>
				<Text className="text-espresso-75 font-body mb-6 max-w-[360px] text-[15px] leading-[22px]">
					We recorded the problem. Try reopening this screen.
				</Text>
				<Pressable
					accessibilityRole="button"
					className="bg-sage-dark self-start rounded-full px-5 py-3"
					onPress={this.handleRetry}
				>
					<Text className="font-body-bold text-[14px] text-white">
						Try again
					</Text>
				</Pressable>
			</View>
		);
	}
}
