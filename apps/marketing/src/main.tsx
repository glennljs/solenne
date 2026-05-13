import { StrictMode, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.tsx";
import { initPostHog } from "./posthog.ts";
import "./styles.css";

const rootElement = document.getElementById("root")!;

if (import.meta.env.PROD) {
	void initPostHog();
}

function renderApp(app: ReactNode) {
	if (rootElement.hasChildNodes()) {
		hydrateRoot(rootElement, app);
		return;
	}

	createRoot(rootElement).render(app);
}

renderApp(
	<StrictMode>
		<App />
	</StrictMode>,
);
