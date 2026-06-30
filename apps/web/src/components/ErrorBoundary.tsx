import { SUPPORT_EMAIL } from "@solenne/constants";
import { Button, Card } from "@solenne/ui";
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
			errorName: error.name,
			errorMessage: error.message,
			componentStack: info.componentStack ?? undefined,
		});
	}

	render(): ReactNode {
		if (this.state.hasError) {
			return (
				<div className="flex h-screen items-center justify-center px-6">
					<Card className="max-w-xl text-center" padding="lg">
						<div className="flex flex-col items-center gap-4">
							<h1 className="font-[var(--ui-font-display)] text-3xl text-[var(--ui-color-espresso)]">
								Something went wrong.
							</h1>
							<p className="text-sm leading-6 text-[var(--ui-color-espresso-50)]">
								We ran into a problem loading this page. Try again, or refresh
								if it keeps happening. If the problem persists, please reach out
								to <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
							</p>
							<Button
								variant="outline"
								onClick={() => this.setState({ hasError: false })}
							>
								Try again
							</Button>
						</div>
					</Card>
				</div>
			);
		}
		return this.props.children;
	}
}
