import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { PostHogProvider } from "posthog-js/react";
import { Suspense, useCallback, useMemo, useState } from "react";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { LoadingScreen } from "../components/LoadingScreen";
import { MetaAttributionCapture } from "../components/MetaAttributionCapture";
import { MetaSignupConversionBridge } from "../components/MetaSignupConversionBridge";
import { NotFoundPage } from "../components/NotFoundPage";
import { RevenueCatBillingBridge } from "../components/RevenueCatBillingBridge";
import { TelemetryBridge } from "../components/TelemetryBridge";
import {
	type AuthSessionPersistence,
	AuthSessionPersistenceContext,
	getAuthTokenStorage,
	getConvexAuthStorageNamespace,
	getStoredAuthSessionPersistence,
	setStoredAuthSessionPersistence,
} from "../lib/authSessionPersistence";
import { posthog } from "../lib/posthog";
import type { RouterContext } from "../router";

export const Route = createRootRouteWithContext<RouterContext>()({
	component: RootLayout,
	notFoundComponent: NotFoundPage,
});

function RootLayout() {
	const { convex } = Route.useRouteContext();
	const storageNamespace = getConvexAuthStorageNamespace(convex);
	const [persistence, setPersistenceState] = useState(
		getStoredAuthSessionPersistence,
	);
	const setPersistence = useCallback(
		(nextPersistence: AuthSessionPersistence) => {
			setStoredAuthSessionPersistence(nextPersistence, storageNamespace);
			setPersistenceState(nextPersistence);
		},
		[storageNamespace],
	);
	const persistenceContextValue = useMemo(
		() => ({ persistence, setPersistence }),
		[persistence, setPersistence],
	);
	const storage = getAuthTokenStorage(persistence);
	return (
		<AuthSessionPersistenceContext.Provider value={persistenceContextValue}>
			<ConvexAuthProvider
				client={convex}
				storage={storage}
				storageNamespace={storageNamespace}
				shouldHandleCode={() =>
					typeof window === "undefined" ||
					!["/reset-password", "/verify-email"].includes(
						window.location.pathname,
					)
				}
			>
				<PostHogProvider client={posthog}>
					<MetaAttributionCapture />
					<TelemetryBridge />
					<RevenueCatBillingBridge />
					<MetaSignupConversionBridge />
					<ErrorBoundary>
						<Suspense fallback={<LoadingScreen />}>
							<Outlet />
						</Suspense>
					</ErrorBoundary>
				</PostHogProvider>
			</ConvexAuthProvider>
		</AuthSessionPersistenceContext.Provider>
	);
}
