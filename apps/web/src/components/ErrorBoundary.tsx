import { Component, type ErrorInfo, type ReactNode } from "react";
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
			error: error.message,
			stack: info.componentStack ?? undefined,
		});
	}

	render(): ReactNode {
		if (this.state.hasError) {
			return (
				<div className="flex flex-col items-center justify-center h-screen gap-4 p-8 text-center">
					<h1 className="text-xl font-semibold">Something went wrong.</h1>
					<button
						type="button"
						className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200"
						onClick={() => this.setState({ hasError: false })}
					>
						Try again
					</button>
				</div>
			);
		}
		return this.props.children;
	}
}