import { BlogIndexPage } from "./pages/BlogIndexPage";
import { BlogPostPage } from "./pages/BlogPostPage";
import { CoparentingPage } from "./pages/CoparentingPage";
import { ForgotPermissionSlipPage } from "./pages/ForgotPermissionSlipPage";
import { HomePage } from "./pages/HomePage";
import { PricingPage } from "./pages/PricingPage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";
import { TermsPage } from "./pages/TermsPage";
import { normalizeMarketingPath } from "./seo";

type AppProps = {
	pathname?: string;
};

function safeDecodePathname(pathname: string) {
	try {
		return decodeURIComponent(pathname);
	} catch {
		return pathname;
	}
}

export default function App({ pathname }: AppProps) {
	const currentPathname =
		pathname ?? (typeof window === "undefined" ? "/" : window.location.pathname);
	const normalizedPath = normalizeMarketingPath(
		safeDecodePathname(currentPathname),
	);

	if (normalizedPath === "/pricing") {
		return <PricingPage />;
	}

	if (normalizedPath === "/privacy") {
		return <PrivacyPolicyPage />;
	}

	if (normalizedPath === "/terms") {
		return <TermsPage />;
	}

	if (normalizedPath === "/forgot-permission-slip") {
		return <ForgotPermissionSlipPage />;
	}

	if (normalizedPath === "/coparenting-school-emails") {
		return <CoparentingPage />;
	}

	if (normalizedPath === "/blog") {
		return <BlogIndexPage />;
	}

	if (normalizedPath.startsWith("/blog/")) {
		return <BlogPostPage slug={normalizedPath.replace(/^\/blog\//, "")} />;
	}

	return <HomePage />;
}
