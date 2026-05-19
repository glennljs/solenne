import { decodeJwt, decodeProtectedHeader } from "jose";

export const APPLE_CLIENT_SECRET_MIN_TTL_SECONDS = 14 * 24 * 60 * 60;
export const APPLE_CLIENT_SECRET_AUDIENCE = "https://appleid.apple.com";

export function checkAppleClientSecretExpiry({
	clientSecret,
	clientId,
	teamId,
	keyId,
	now = new Date(),
	minTtlSeconds = APPLE_CLIENT_SECRET_MIN_TTL_SECONDS,
}) {
	if (typeof clientSecret !== "string" || clientSecret.trim().length === 0) {
		throw new Error("AUTH_APPLE_CLIENT_SECRET is required");
	}

	let header;
	let claims;
	try {
		header = decodeProtectedHeader(clientSecret);
		claims = decodeJwt(clientSecret);
	} catch {
		throw new Error("AUTH_APPLE_CLIENT_SECRET is malformed");
	}

	if (header.alg !== "ES256") {
		throw new Error("AUTH_APPLE_CLIENT_SECRET must use ES256");
	}
	if (header.kid !== keyId) {
		throw new Error("AUTH_APPLE_CLIENT_SECRET kid does not match APPLE_KEY_ID");
	}
	if (claims.iss !== teamId) {
		throw new Error("AUTH_APPLE_CLIENT_SECRET iss does not match APPLE_TEAM_ID");
	}
	if (claims.sub !== clientId) {
		throw new Error(
			"AUTH_APPLE_CLIENT_SECRET sub does not match AUTH_APPLE_CLIENT_ID",
		);
	}
	if (claims.aud !== APPLE_CLIENT_SECRET_AUDIENCE) {
		throw new Error("AUTH_APPLE_CLIENT_SECRET aud must be Apple");
	}
	if (typeof claims.iat !== "number") {
		throw new Error("AUTH_APPLE_CLIENT_SECRET is missing iat");
	}
	if (typeof claims.exp !== "number") {
		throw new Error("AUTH_APPLE_CLIENT_SECRET is missing exp");
	}

	const nowSeconds = Math.floor(now.getTime() / 1000);
	const secondsRemaining = claims.exp - nowSeconds;
	if (secondsRemaining <= 0) {
		throw new Error("AUTH_APPLE_CLIENT_SECRET is expired");
	}
	if (secondsRemaining < minTtlSeconds) {
		throw new Error("AUTH_APPLE_CLIENT_SECRET expires in under 14 days");
	}

	return {
		expiresAt: new Date(claims.exp * 1000).toISOString(),
		secondsRemaining,
	};
}

const requiredEnv = (name, env = process.env) => {
	const value = env[name];
	if (typeof value !== "string" || value.trim().length === 0) {
		throw new Error(`${name} is required`);
	}
	return value.trim();
};

export function checkAppleClientSecretExpiryFromEnv(env = process.env) {
	return checkAppleClientSecretExpiry({
		clientSecret: requiredEnv("AUTH_APPLE_CLIENT_SECRET", env),
		clientId: requiredEnv("AUTH_APPLE_CLIENT_ID", env),
		teamId: requiredEnv("APPLE_TEAM_ID", env),
		keyId: requiredEnv("APPLE_KEY_ID", env),
	});
}

if (import.meta.url === `file://${process.argv[1]}`) {
	try {
		const result = checkAppleClientSecretExpiryFromEnv();
		process.stdout.write(
			`AUTH_APPLE_CLIENT_SECRET is valid until ${result.expiresAt}\n`,
		);
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exit(1);
	}
}
