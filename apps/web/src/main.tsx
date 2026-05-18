import { ConvexQueryClient } from "@convex-dev/react-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initPostHog } from "./lib/posthog";
import { router } from "./router";
import "@solenne/ui/tokens.css";
import "@solenne/ui/styles.css";
import "./styles.css";

const convexUrl = import.meta.env.VITE_CONVEX_URL;

if (!convexUrl) {
	document.body.innerHTML =
		"<p style='padding:2rem'>Missing VITE_CONVEX_URL — check your .env</p>";
} else {
	const posthogKey = import.meta.env.VITE_POSTHOG_KEY;
	const posthogHost = import.meta.env.VITE_POSTHOG_HOST;
	const posthogUiHost = import.meta.env.VITE_POSTHOG_UI_HOST;

	if (posthogKey && posthogHost && import.meta.env.PROD) {
		initPostHog(posthogKey, posthogHost, posthogUiHost);
	}

	const convex = new ConvexReactClient(convexUrl);
	const convexQueryClient = new ConvexQueryClient(convex);
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				queryKeyHashFn: convexQueryClient.hashFn(),
				queryFn: convexQueryClient.queryFn(),
			},
		},
	});

	convexQueryClient.connect(queryClient);
	router.update({ context: { convex, queryClient } });

	createRoot(document.getElementById("root")!).render(
		<StrictMode>
			<QueryClientProvider client={queryClient}>
				<RouterProvider router={router} />
			</QueryClientProvider>
		</StrictMode>,
	);
}
