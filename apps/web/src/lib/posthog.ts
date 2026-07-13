import posthog from "posthog-js";
import { sanitizePostHogCapture } from "./posthogPrivacy";

function getUiHost(apiHost: string): string {
	return apiHost.includes("eu.")
		? "https://eu.posthog.com"
		: "https://us.posthog.com";
}

export function initPostHog(
	key: string,
	host: string,
	uiHost = getUiHost(host),
): void {
	posthog.init(key, {
		api_host: host,
		ui_host: uiHost,
		defaults: "2026-01-30",
		disable_session_recording: false,
		person_profiles: "identified_only",
		before_send: sanitizePostHogCapture,
		session_recording: {
			blockSelector: ".ph-no-capture",
			maskAllInputs: true,
		},
	});
}

export function identifyUser(
	userId: string,
	traits?: Record<string, unknown>,
): void {
	if (typeof posthog.identify === "function") {
		posthog.identify(userId, traits);
	}
}

export function groupHousehold(
	householdId: string,
	properties?: Record<string, unknown>,
): void {
	if (typeof posthog.group === "function") {
		posthog.group("household", householdId, properties);
	}
}

export function resetUser(): void {
	if (typeof posthog.reset === "function") {
		posthog.reset();
	}
}

export { posthog };
