import { PrivacyPolicyPage } from "./components/PrivacyPolicyPage";
import { HomePage } from "./pages/HomePage";

export default function App() {
	const normalizedPath = decodeURIComponent(window.location.pathname)
		.trim()
		.replace(/\/+$/, "");

	if (normalizedPath === "/privacy") {
		return <PrivacyPolicyPage />;
	}

	return <HomePage />;
}
