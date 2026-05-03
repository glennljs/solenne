import posthog from "posthog-js";

const posthogKey = import.meta.env.VITE_POSTHOG_KEY?.trim();
const posthogHost =
	import.meta.env.VITE_POSTHOG_HOST?.trim() || "https://us.i.posthog.com";
const waitlistSource = "marketing_site";

let initialized = false;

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

function normalizeEmail(email: string) {
	return email.trim().toLowerCase();
}

function getEmailDomain(email: string) {
	const [, domain] = normalizeEmail(email).split("@");
	return domain ?? "unknown";
}

function captureEvent(
	eventName: string,
	properties: Record<string, string | number | boolean | null | undefined>,
) {
	if (!isEnabled() || typeof window === "undefined") {
		return;
	}

	if (!initialized) {
		initPostHog();
	}

	if (!initialized) {
		return;
	}

	posthog.capture(eventName, {
		path: getCurrentPath(),
		...properties,
	});
}

export function initPostHog() {
	if (initialized || typeof window === "undefined" || !isEnabled()) {
		return;
	}

	posthog.init(posthogKey!, {
		api_host: posthogHost,
		ui_host: getUiHost(posthogHost),
		person_profiles: "always",
		autocapture: true,
		capture_pageview: true,
		defaults: '2026-01-30',
	});

	initialized = true;
}

export type MarketingPage =
	| "home"
	| "blog"
	| "pricing"
	| "privacy"
	| "terms"
	| "forgot_permission_slip"
	| "coparenting_school_emails";
type MarketingHrefKind = "anchor" | "route" | "mailto" | "external";

type MarketingNavigationClick = {
	page: MarketingPage;
	location: string;
	target: string;
	hrefKind: MarketingHrefKind;
};

export function captureMarketingPageView(page: MarketingPage) {
	captureEvent("marketing_page_view", { page });
}

export function captureMarketingNavigationClick({
	page,
	location,
	target,
	hrefKind,
}: MarketingNavigationClick) {
	captureEvent("marketing_navigation_clicked", {
		page,
		location,
		target,
		href_kind: hrefKind,
	});
}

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
	captureEvent("marketing_cta_clicked", {
		page,
		location,
		target,
	});
}

export function captureMarketingPricingViewed(page: MarketingPage = "home") {
	captureEvent("marketing_pricing_viewed", { page });
}

export function captureMarketingFaqToggle({
	page = "home",
	faqId,
	action,
}: {
	page?: MarketingPage;
	faqId: string;
	action: "opened" | "closed";
}) {
	captureEvent("marketing_faq_toggled", {
		page,
		faq_id: faqId,
		action,
	});
}

type WaitlistJoinedEvent = {
	email: string;
};

export function captureWaitlistJoined({ email }: WaitlistJoinedEvent) {
	captureEvent("marketing_waitlist_joined", {
		waitlist_source: waitlistSource,
		email_domain: getEmailDomain(email),
	});
}

export function captureWaitlistDuplicate({ email }: WaitlistJoinedEvent) {
	captureEvent("marketing_waitlist_duplicate_submission", {
		waitlist_source: waitlistSource,
		email_domain: getEmailDomain(email),
	});
}

export function captureWaitlistJoinFailed({ reason }: { reason: string }) {
	captureEvent("marketing_waitlist_join_failed", {
		waitlist_source: waitlistSource,
		reason,
	});
}

export function captureWaitlistUnavailableViewed() {
	captureEvent("marketing_waitlist_unavailable_viewed", {
		waitlist_source: waitlistSource,
	});
}

export function captureWaitlistManualFallbackClick() {
	captureEvent("marketing_waitlist_manual_fallback_clicked", {
		page: "home",
		waitlist_source: waitlistSource,
	});
}
