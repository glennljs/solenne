import { useEffect } from "react";
import { AdsPage } from "./pages/AdsPage";
import { BlogIndexPage } from "./pages/BlogIndexPage";
import { IconsPage } from "./pages/IconsPage";
import { BlogPostPage } from "./pages/BlogPostPage";
import { BuriedInParagraph6Page } from "./pages/BuriedInParagraph6Page";
import { CoparentingPage } from "./pages/CoparentingPage";
import { ForgotPermissionSlipPage } from "./pages/ForgotPermissionSlipPage";
import { HomePage } from "./pages/HomePage";
import { PricingPage } from "./pages/PricingPage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";
import { ScreenshotsPage } from "./pages/ScreenshotsPage";
import { SplashPage } from "./pages/SplashPage";
import { SupportPage } from "./pages/SupportPage";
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

function getHashTargetId() {
	if (typeof window === "undefined" || !window.location.hash) {
		return null;
	}

	try {
		return decodeURIComponent(window.location.hash.slice(1));
	} catch {
		return window.location.hash.slice(1);
	}
}

function scrollToHashTarget() {
	const targetId = getHashTargetId();
	if (!targetId) {
		return;
	}

	document.getElementById(targetId)?.scrollIntoView();
}

export default function App({ pathname }: AppProps) {
	const currentPathname =
		pathname ?? (typeof window === "undefined" ? "/" : window.location.pathname);
	const decodedPathname = safeDecodePathname(currentPathname);
	const isAdsRoute =
		decodedPathname.replace(/\/+$/, "") === "/ads" && import.meta.env.DEV;
	const isIconsRoute =
		decodedPathname.replace(/\/+$/, "") === "/icons" && import.meta.env.DEV;
	const isSplashRoute =
		decodedPathname.replace(/\/+$/, "") === "/splash" && import.meta.env.DEV;
	const isScreenshotsRoute =
		decodedPathname.replace(/\/+$/, "") === "/screenshots" && import.meta.env.DEV;
	const normalizedPath = normalizeMarketingPath(decodedPathname);

	useEffect(() => {
		if (typeof window === "undefined") {
			return;
		}

		const scheduleHashScroll = () => {
			window.requestAnimationFrame(scrollToHashTarget);
		};

		scheduleHashScroll();
		window.addEventListener("hashchange", scheduleHashScroll);

		return () => {
			window.removeEventListener("hashchange", scheduleHashScroll);
		};
	}, [normalizedPath]);

	if (isAdsRoute) {
		return <AdsPage />;
	}

	if (isIconsRoute) {
		return <IconsPage />;
	}

	if (isSplashRoute) {
		return <SplashPage />;
	}

	if (isScreenshotsRoute) {
		return <ScreenshotsPage />;
	}

	if (normalizedPath === "/pricing") {
		return <PricingPage />;
	}

	if (normalizedPath === "/privacy") {
		return <PrivacyPolicyPage />;
	}

	if (normalizedPath === "/terms") {
		return <TermsPage />;
	}

	if (normalizedPath === "/support") {
		return <SupportPage />;
	}

	if (normalizedPath === "/forgot-permission-slip") {
		return <ForgotPermissionSlipPage />;
	}

	if (normalizedPath === "/coparenting-school-emails") {
		return <CoparentingPage />;
	}

	if (normalizedPath === "/buried-in-paragraph-6") {
		return <BuriedInParagraph6Page />;
	}

	if (normalizedPath === "/blog") {
		return <BlogIndexPage />;
	}

	if (normalizedPath.startsWith("/blog/")) {
		return <BlogPostPage slug={normalizedPath.replace(/^\/blog\//, "")} />;
	}

	return <HomePage />;
}
