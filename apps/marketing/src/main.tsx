import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.tsx";
import { initPostHog } from "./posthog.ts";
import "./styles.css";

const convexUrl = import.meta.env.VITE_CONVEX_URL;
const rootElement = document.getElementById("root")!;

if (import.meta.env.PROD) {
	initPostHog();
}

function renderApp(app: ReactNode) {
	if (rootElement.hasChildNodes()) {
		hydrateRoot(rootElement, app);
		return;
	}

	createRoot(rootElement).render(app);
}

if (!convexUrl) {
	console.error(
		"Missing VITE_CONVEX_URL. Rendering without Convex so the landing page stays available.",
	);

	renderApp(
		<StrictMode>
			<App />
		</StrictMode>,
	);
} else {
	const convex = new ConvexReactClient(convexUrl);

	renderApp(
		<StrictMode>
			<ConvexProvider client={convex}>
				<App />
			</ConvexProvider>
		</StrictMode>,
	);
}
