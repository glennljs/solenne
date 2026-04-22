import { HomePage } from "./pages/HomePage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";

export default function App() {
	const normalizedPath = decodeURIComponent(window.location.pathname)
		.trim()
		.replace(/\/+$/, "");

	if (normalizedPath === "/privacy") {
		return <PrivacyPolicyPage />;
	}

	return <HomePage />;
}
