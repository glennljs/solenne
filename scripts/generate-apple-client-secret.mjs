import { importPKCS8, SignJWT } from "jose";

export const APPLE_CLIENT_SECRET_TTL_SECONDS = 30 * 24 * 60 * 60;
export const APPLE_CLIENT_SECRET_AUDIENCE = "https://appleid.apple.com";

const requiredEnv = (name, env = process.env) => {
	const value = env[name];
	if (typeof value !== "string" || value.trim().length === 0) {
		throw new Error(`${name} is required`);
	}
	return value.trim();
};

const normalizePrivateKey = (privateKey) => privateKey.replace(/\\n/g, "\n");

export async function generateAppleClientSecret({
	teamId,
	keyId,
	clientId,
	privateKey,
	now = new Date(),
	ttlSeconds = APPLE_CLIENT_SECRET_TTL_SECONDS,
}) {
	if (ttlSeconds <= 0) {
		throw new Error("ttlSeconds must be greater than zero");
	}

	const issuedAt = Math.floor(now.getTime() / 1000);
	const signingKey = await importPKCS8(normalizePrivateKey(privateKey), "ES256");

	return await new SignJWT({})
		.setProtectedHeader({ alg: "ES256", kid: keyId })
		.setIssuer(teamId)
		.setSubject(clientId)
		.setAudience(APPLE_CLIENT_SECRET_AUDIENCE)
		.setIssuedAt(issuedAt)
		.setExpirationTime(issuedAt + ttlSeconds)
		.sign(signingKey);
}

export async function generateAppleClientSecretFromEnv(env = process.env) {
	return await generateAppleClientSecret({
		teamId: requiredEnv("APPLE_TEAM_ID", env),
		keyId: requiredEnv("APPLE_KEY_ID", env),
		clientId: requiredEnv("AUTH_APPLE_CLIENT_ID", env),
		privateKey: requiredEnv("APPLE_PRIVATE_KEY", env),
	});
}

if (import.meta.url === `file://${process.argv[1]}`) {
	try {
		process.stdout.write(`${await generateAppleClientSecretFromEnv()}\n`);
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exit(1);
	}
}
