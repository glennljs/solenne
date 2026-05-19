import assert from "node:assert/strict";
import test from "node:test";
import { exportPKCS8, generateKeyPair, jwtVerify } from "jose";
import {
	APPLE_CLIENT_SECRET_AUDIENCE,
	generateAppleClientSecret,
} from "./generate-apple-client-secret.mjs";
import { checkAppleClientSecretExpiry } from "./check-apple-client-secret-expiry.mjs";

const buildFixture = async () => {
	const { privateKey, publicKey } = await generateKeyPair("ES256", {
		extractable: true,
	});
	return {
		publicKey,
		privateKey: await exportPKCS8(privateKey),
		teamId: "TEAM123456",
		keyId: "KEY1234567",
		clientId: "life.solenne.web",
		now: new Date("2026-05-19T00:00:00.000Z"),
	};
};

test("generated Apple client secret has the expected ES256 header and claims", async () => {
	const fixture = await buildFixture();
	const token = await generateAppleClientSecret(fixture);
	const { payload, protectedHeader } = await jwtVerify(token, fixture.publicKey, {
		audience: APPLE_CLIENT_SECRET_AUDIENCE,
		issuer: fixture.teamId,
		subject: fixture.clientId,
		currentDate: fixture.now,
	});

	assert.equal(protectedHeader.alg, "ES256");
	assert.equal(protectedHeader.kid, fixture.keyId);
	assert.equal(payload.iss, fixture.teamId);
	assert.equal(payload.sub, fixture.clientId);
	assert.equal(payload.aud, APPLE_CLIENT_SECRET_AUDIENCE);
	assert.equal(payload.iat, Math.floor(fixture.now.getTime() / 1000));
	assert.equal(payload.exp, payload.iat + 30 * 24 * 60 * 60);
});

test("expiry checker passes for a fresh generated secret", async () => {
	const fixture = await buildFixture();
	const token = await generateAppleClientSecret(fixture);

	const result = checkAppleClientSecretExpiry({
		clientSecret: token,
		clientId: fixture.clientId,
		teamId: fixture.teamId,
		keyId: fixture.keyId,
		now: fixture.now,
	});

	assert.equal(result.secondsRemaining, 30 * 24 * 60 * 60);
});

test("expiry checker fails below 14 days", async () => {
	const fixture = await buildFixture();
	const token = await generateAppleClientSecret({
		...fixture,
		ttlSeconds: 13 * 24 * 60 * 60,
	});

	assert.throws(
		() =>
			checkAppleClientSecretExpiry({
				clientSecret: token,
				clientId: fixture.clientId,
				teamId: fixture.teamId,
				keyId: fixture.keyId,
				now: fixture.now,
			}),
		/expires in under 14 days/,
	);
});
