const DEFAULT_GLENN_EMAIL = "glenn@solenne.life";
const DEFAULT_NOREPLY_EMAIL = "noreply@solenne.life";
const DEFAULT_SUPPORT_EMAIL = "support@solenne.life";

function envAddress(key: string, fallback: string) {
	const value = process.env[key]?.trim();
	return value && value.length > 0 ? value : fallback;
}

function formatAddress(name: string, email: string) {
	return `${name} <${email}>`;
}

export function getGlennEmail() {
	return envAddress("GLENN_EMAIL", DEFAULT_GLENN_EMAIL);
}

export function getNoreplyEmail() {
	return envAddress("NOREPLY_EMAIL", DEFAULT_NOREPLY_EMAIL);
}

export function getSupportEmail() {
	return envAddress("SUPPORT_EMAIL", DEFAULT_SUPPORT_EMAIL);
}

export function getGlennFromAddress() {
	return formatAddress("Glenn at Solenne", getGlennEmail());
}

export function getNoreplyFromAddress() {
	return formatAddress("Solenne", getNoreplyEmail());
}
