import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { log } from "../lib/logger";

// React requires a class component for error boundaries. The class is kept as a
// private implementation detail; the public API is the arrow-function export below.

type Props = { children: ReactNode };
type State = { hasError: boolean };

export class ErrorBoundary extends Component<Props, State> {
	state: State = { hasError: false };

	static getDerivedStateFromError(): State {
		return { hasError: true };
	}

	componentDidCatch(error: Error, info: ErrorInfo): void {
		log.error("Uncaught React error", {
			errorName: error.name,
			errorMessage: error.message,
			componentStack: info.componentStack ?? undefined,
		});
	}

	render(): ReactNode {
		if (this.state.hasError) {
			return (
				<div className="flex flex-col items-center justify-center h-screen gap-4 p-8 text-center">
					<h1 className="text-xl font-semibold">Something went wrong.</h1>
					<Button
						variant="outline"
						onClick={() => this.setState({ hasError: false })}
					>
						Try again
					</Button>
				</div>
			);
		}
		return this.props.children;
	}
}
