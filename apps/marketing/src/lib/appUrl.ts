const FALLBACK_APP_URL = "https://app.solenne.life";

function appBaseUrl() {
	const configured = import.meta.env.VITE_APP_URL?.trim();
	const base = configured && configured.length > 0 ? configured : FALLBACK_APP_URL;
	const url = base.startsWith("http") ? base : `https://${base}`;
	return url.replace(/\/$/, "");
}

export function appSignUpUrl() {
	return `${appBaseUrl()}/sign-up`;
}

export function appSignInUrl() {
	return `${appBaseUrl()}/sign-in`;
}
