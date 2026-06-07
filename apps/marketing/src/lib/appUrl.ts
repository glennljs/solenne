const FALLBACK_APP_URL = "https://app.solenne.life";
const ATTRIBUTION_PARAMS = [
	"fbclid",
	"utm_source",
	"utm_medium",
	"utm_campaign",
	"utm_term",
	"utm_content",
	"utm_id",
	"campaign_id",
	"adset_id",
	"ad_id",
	"gclid",
	"gbraid",
	"wbraid",
	"ttclid",
	"msclkid",
	"li_fat_id",
] as const;

function appBaseUrl() {
	const configured = import.meta.env.VITE_APP_URL?.trim();
	const base = configured && configured.length > 0 ? configured : FALLBACK_APP_URL;
	const url = base.startsWith("http") ? base : `https://${base}`;
	return url.replace(/\/$/, "");
}

function appSignUpBaseUrl() {
	return `${appBaseUrl()}/sign-up`;
}

function appendCurrentAttribution(targetUrl: string) {
	if (typeof window === "undefined") {
		return targetUrl;
	}

	const url = new URL(targetUrl);
	const currentParams = new URLSearchParams(window.location.search);
	for (const key of ATTRIBUTION_PARAMS) {
		const value = currentParams.get(key);
		if (value && !url.searchParams.has(key)) {
			url.searchParams.set(key, value);
		}
	}
	return url.toString();
}

function isSignUpAnchor(anchor: HTMLAnchorElement) {
	const signUpUrl = new URL(appSignUpBaseUrl());
	const href = new URL(anchor.href);
	return href.origin === signUpUrl.origin && href.pathname === signUpUrl.pathname;
}

function updateSignUpAnchor(anchor: HTMLAnchorElement) {
	if (!isSignUpAnchor(anchor)) {
		return;
	}
	anchor.href = appendCurrentAttribution(anchor.href);
}

export function appSignUpUrl() {
	return appSignUpBaseUrl();
}

export function installSignUpAttributionForwarding() {
	if (typeof window === "undefined") {
		return;
	}

	window.setTimeout(() => {
		for (const anchor of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
			updateSignUpAnchor(anchor);
		}
	}, 0);

	document.addEventListener(
		"click",
		(event) => {
			if (!(event.target instanceof Element)) {
				return;
			}
			const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
			if (anchor) {
				updateSignUpAnchor(anchor);
			}
		},
		{ capture: true },
	);
}

export function appSignInUrl() {
	return `${appBaseUrl()}/sign-in`;
}
