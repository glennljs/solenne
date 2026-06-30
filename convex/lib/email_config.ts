import { GLENN_EMAIL, NOREPLY_EMAIL, SUPPORT_EMAIL } from "@solenne/constants";
import { env } from "../_generated/server";

const DEFAULT_GLENN_EMAIL = GLENN_EMAIL;
const DEFAULT_NOREPLY_EMAIL = NOREPLY_EMAIL;
const DEFAULT_SUPPORT_EMAIL = SUPPORT_EMAIL;

function envAddress(value: string | undefined, fallback: string) {
	const trimmed = value?.trim();
	return trimmed && trimmed.length > 0 ? trimmed : fallback;
}

function formatAddress(name: string, email: string) {
	return `${name} <${email}>`;
}

export function getGlennEmail() {
	return envAddress(env.GLENN_EMAIL, DEFAULT_GLENN_EMAIL);
}

export function getNoreplyEmail() {
	return envAddress(env.NOREPLY_EMAIL, DEFAULT_NOREPLY_EMAIL);
}

export function getSupportEmail() {
	return envAddress(env.SUPPORT_EMAIL, DEFAULT_SUPPORT_EMAIL);
}

export function getGlennFromAddress() {
	return formatAddress("Glenn at Solenne", getGlennEmail());
}

export function getNoreplyFromAddress() {
	return formatAddress("Solenne", getNoreplyEmail());
}
