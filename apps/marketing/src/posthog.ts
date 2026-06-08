import type posthogModule from "posthog-js";
const posthogKey = import.meta.env.VITE_POSTHOG_KEY?.trim();
const posthogHost =
	import.meta.env.VITE_POSTHOG_HOST?.trim() || "https://us.i.posthog.com";

let initialized = false;
let posthogPromise: Promise<typeof posthogModule> | null = null;
let initPromise: Promise<void> | null = null;

function getCurrentPath() {
	if (typeof window === "undefined") {
		return "/";
	}

	return `${window.location.pathname}${window.location.search}`;
}

function isEnabled() {
	return Boolean(posthogKey) && import.meta.env.PROD;
}

function getUiHost(apiHost: string) {
	return apiHost.includes("eu.")
		? "https://eu.posthog.com"
		: "https://us.posthog.com";
}

async function loadPostHog() {
	posthogPromise ??= import("posthog-js").then((module) => module.default);
	return await posthogPromise;
}

async function captureEvent(
	eventName: string,
	properties: Record<string, string | number | boolean | null | undefined>,
) {
	if (!isEnabled() || typeof window === "undefined") {
		return;
	}

	if (!initialized) {
		await initPostHog();
	}

	if (!initialized) {
		return;
	}

	const posthog = await loadPostHog();
	posthog.capture(eventName, {
		path: getCurrentPath(),
		...properties,
	});
}

export async function initPostHog() {
	if (initialized || typeof window === "undefined" || !isEnabled()) {
		return;
	}

	initPromise ??= loadPostHog().then((posthog) => {
		posthog.init(posthogKey!, {
			api_host: posthogHost,
			ui_host: getUiHost(posthogHost),
			defaults: '2026-01-30',
		});

		initialized = true;
	});
	await initPromise;
}

export type MarketingPage =
	| "home"
	| "blog"
	| "about"
	| "pricing"
	| "privacy"
	| "support"
	| "terms"
	| "forgot_permission_slip"
	| "coparenting_school_emails"
	| "buried_in_paragraph_6"
	| "v2";
type MarketingCtaClick = {
	page: MarketingPage;
	location: string;
	target: string;
};

export function captureMarketingCtaClick({
	page,
	location,
	target,
}: MarketingCtaClick) {
	void captureEvent("marketing_cta_clicked", {
		page,
		location,
		target,
	});
}

export function captureMarketingPricingViewed(page: MarketingPage = "home") {
	void captureEvent("marketing_pricing_viewed", { page });
}
