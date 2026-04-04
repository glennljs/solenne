import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { initPostHog } from "./posthog.ts";
import "./styles.css";

const convexUrl = import.meta.env.VITE_CONVEX_URL;
const root = createRoot(document.getElementById("root")!);

initPostHog();

if (!convexUrl) {
	console.error(
		"Missing VITE_CONVEX_URL. Rendering without Convex so the landing page stays available.",
	);

	root.render(
		<StrictMode>
			<App waitlistEnabled={false} />
		</StrictMode>,
	);
} else {
	const convex = new ConvexReactClient(convexUrl);

	root.render(
		<StrictMode>
			<ConvexProvider client={convex}>
				<App waitlistEnabled />
			</ConvexProvider>
		</StrictMode>,
	);
}
