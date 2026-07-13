import type { CaptureResult } from "posthog-js";

const AUTH_PATHS = new Set([
	"/accept-invite",
	"/reset-password",
	"/sign-in",
	"/sign-up",
	"/verify-email",
]);

const sanitizeUrl = (value: unknown): unknown => {
	if (typeof value !== "string") return value;
	try {
		const url = new URL(value, "https://app.solenne.life");
		if (!AUTH_PATHS.has(url.pathname)) return value;
		return value.startsWith("http")
			? `${url.origin}${url.pathname}`
			: url.pathname;
	} catch {
		return value;
	}
};

export const sanitizePostHogCapture = (
	capture: CaptureResult | null,
): CaptureResult | null => {
	if (!capture) return null;
	const properties = { ...capture.properties };
	for (const key of ["$current_url", "$referrer", "path"] as const) {
		properties[key] = sanitizeUrl(properties[key]);
	}
	return { ...capture, properties };
};
