import posthog from "posthog-js";

export function initPostHog(key: string, host: string): void {
	posthog.init(key, {
		api_host: host,
		person_profiles: "identified_only",
		capture_pageview: false,
	});
}

export function identifyUser(
	userId: string,
	traits?: Record<string, unknown>,
): void {
	posthog.identify(userId, traits);
}

export function resetUser(): void {
	posthog.reset();
}

export { posthog };
