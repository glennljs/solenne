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

export function initPostHog() {
	if (initialized || typeof window === "undefined" || !posthogKey) {
		return;
	}

	posthog.init(posthogKey, {
		api_host: posthogHost,
		ui_host: getUiHost(posthogHost),
		person_profiles: "identified_only",
		defaults: '2026-01-30',
	});

	initialized = true;
}

type WaitlistContext = {
	hookVariant: string;
};

type WaitlistJoinedEvent = WaitlistContext & {
	email: string;
};

export function captureWaitlistJoined({
	email,
	hookVariant,
}: WaitlistJoinedEvent) {
	if (!isEnabled()) {
		return;
	}

	const normalizedEmail = normalizeEmail(email);

	posthog.identify(normalizedEmail, {
		email: normalizedEmail,
		email_domain: getEmailDomain(normalizedEmail),
		waitlist_status: "joined",
		waitlist_source: "marketing_site",
		hook_variant: hookVariant,
	});

	posthog.capture("waitlist_joined", {
		hook_variant: hookVariant,
		path: getCurrentPath(),
		waitlist_source: "marketing_site",
		email_domain: getEmailDomain(normalizedEmail),
	});
}

export function captureWaitlistJoinFailed({
	hookVariant,
	reason,
}: WaitlistContext & { reason: string }) {
	if (!isEnabled()) {
		return;
	}

	posthog.capture("waitlist_join_failed", {
		hook_variant: hookVariant,
		path: getCurrentPath(),
		reason,
	});
}
