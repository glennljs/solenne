import { HomePage } from "./pages/HomePage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";
import { TermsPage } from "./pages/TermsPage";

export default function App() {
	const normalizedPath = decodeURIComponent(window.location.pathname)
		.trim()
		.replace(/\/+$/, "");

	if (normalizedPath === "/privacy") {
		return <PrivacyPolicyPage />;
	}

	if (normalizedPath === "/terms") {
		return <TermsPage />;
	}

	return <HomePage />;
}
