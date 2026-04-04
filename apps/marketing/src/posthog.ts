import posthog from "posthog-js";

const posthogKey = import.meta.env.VITE_POSTHOG_KEY?.trim();
const posthogHost =
	import.meta.env.VITE_POSTHOG_HOST?.trim() || "https://us.i.posthog.com";

let initialized = false;

function getCurrentPath() {
	if (typeof window === "undefined") {
		return "/";
	}

	return `${window.location.pathname}${window.location.search}`;
}

function isEnabled() {
	return Boolean(posthogKey);
}

export function initPostHog() {
	if (initialized || typeof window === "undefined" || !posthogKey) {
		return;
	}

	posthog.init(posthogKey, {
		api_host: posthogHost,
		capture_pageview: "history_change",
		capture_pageleave: "if_capture_pageview",
		defaults: "2025-05-24",
		person_profiles: "identified_only",
	});

	initialized = true;
}

type WaitlistEvent = {
	hookVariant: string;
};

export function captureWaitlistJoined({ hookVariant }: WaitlistEvent) {
	if (!isEnabled()) {
		return;
	}

	posthog.capture("waitlist_joined", {
		hook_variant: hookVariant,
		path: getCurrentPath(),
	});
}

export function captureWaitlistJoinFailed({
	hookVariant,
	reason,
}: WaitlistEvent & { reason: string }) {
	if (!isEnabled()) {
		return;
	}

	posthog.capture("waitlist_join_failed", {
		hook_variant: hookVariant,
		path: getCurrentPath(),
		reason,
	});
}
