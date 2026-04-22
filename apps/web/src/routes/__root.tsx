import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { PostHogProvider } from "posthog-js/react";
import { Suspense } from "react";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { LoadingScreen } from "../components/LoadingScreen";
import { NotFoundPage } from "../components/NotFoundPage";
import { TelemetryBridge } from "../components/TelemetryBridge";
import { posthog } from "../lib/posthog";
import type { RouterContext } from "../router";

export const Route = createRootRouteWithContext<RouterContext>()({
	component: RootLayout,
	notFoundComponent: NotFoundPage,
});

function RootLayout() {
	const { convex } = Route.useRouteContext();
	return (
		<ConvexAuthProvider
			client={convex}
			shouldHandleCode={() =>
				typeof window === "undefined" ||
				window.location.pathname !== "/verify-email"
			}
		>
			<PostHogProvider client={posthog}>
				<TelemetryBridge />
				<ErrorBoundary>
					<Suspense fallback={<LoadingScreen />}>
						<Outlet />
					</Suspense>
				</ErrorBoundary>
			</PostHogProvider>
		</ConvexAuthProvider>
	);
}
