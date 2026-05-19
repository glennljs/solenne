import { ConvexCredentials } from "@convex-dev/auth/providers/ConvexCredentials";
import { createAccount } from "@convex-dev/auth/server";
import {
	createLocalJWKSet,
	createRemoteJWKSet,
	type JSONWebKeySet,
	type JWTPayload,
	jwtVerify,
} from "jose";
import type { DataModel } from "../_generated/dataModel";
import { normalizeEmailAddress } from "./email_addresses";

const APPLE_ISSUER = "https://appleid.apple.com";
const APPLE_JWKS_URL = `${APPLE_ISSUER}/auth/keys`;

type AppleVerifier = (
	idToken: string,
	audiences: string[],
) => Promise<JWTPayload & AppleClaims>;

type AppleClaims = {
	sub?: string;
	email?: string;
	email_verified?: boolean | "true" | "false";
};

const remoteAppleJwks = createRemoteJWKSet(new URL(APPLE_JWKS_URL));

function getJwksForEnv(env: NodeJS.ProcessEnv) {
	const localJwks = env.AUTH_APPLE_LOCAL_JWKS;
	if (!localJwks) return remoteAppleJwks;
	const parsed = JSON.parse(localJwks) as JSONWebKeySet;
	return createLocalJWKSet(parsed);
}

async function verifyWithRemoteJwks(idToken: string, audiences: string[]) {
	const jwks = getJwksForEnv(process.env);
	const { payload } = await jwtVerify(idToken, jwks, {
		issuer: APPLE_ISSUER,
		audience: audiences,
	});
	return payload as JWTPayload & AppleClaims;
}

function isAppleEmailVerified(value: AppleClaims["email_verified"]) {
	return value === true || value === "true";
}

function buildName(
	firstName: string | null | undefined,
	lastName: string | null | undefined,
	fallback: string,
) {
	const full = [firstName?.trim(), lastName?.trim()].filter(Boolean).join(" ");
	return full || fallback;
}

function getAppleAudiences(env: NodeJS.ProcessEnv) {
	const audiences = new Set<string>();
	if (env.AUTH_APPLE_CLIENT_ID) audiences.add(env.AUTH_APPLE_CLIENT_ID);
	if (env.AUTH_APPLE_IOS_BUNDLE_ID) audiences.add(env.AUTH_APPLE_IOS_BUNDLE_ID);
	return [...audiences];
}

export type AppleNativeProviderOptions = {
	verifier?: AppleVerifier;
};

export function appleNativeCredentialsProvider(
	options: AppleNativeProviderOptions = {},
) {
	const verifier = options.verifier ?? verifyWithRemoteJwks;
	return ConvexCredentials<DataModel>({
		id: "apple-native",
		authorize: async (credentials, ctx) => {
			const idToken = credentials.idToken;
			if (typeof idToken !== "string" || idToken.length === 0) {
				throw new Error("apple-native sign-in requires an idToken");
			}

			const audiences = getAppleAudiences(process.env);
			if (audiences.length === 0) {
				throw new Error(
					"apple-native sign-in requires AUTH_APPLE_CLIENT_ID or AUTH_APPLE_IOS_BUNDLE_ID",
				);
			}

			const claims = await verifier(idToken, audiences);
			const sub = claims.sub;
			if (!sub) {
				throw new Error("Apple identityToken is missing sub claim");
			}

			const rawEmail = typeof claims.email === "string" ? claims.email : "";
			const email = rawEmail ? normalizeEmailAddress(rawEmail) : "";
			const emailVerified = isAppleEmailVerified(claims.email_verified);

			const firstName =
				typeof credentials.firstName === "string"
					? credentials.firstName
					: null;
			const lastName =
				typeof credentials.lastName === "string" ? credentials.lastName : null;

			const profile: Record<string, unknown> = {
				name: buildName(firstName, lastName, email),
				emailVerified,
			};
			if (email) profile.email = email;

			const { user } = await createAccount<DataModel>(ctx, {
				provider: "apple-native",
				account: { id: sub },
				profile: profile as Parameters<
					typeof createAccount<DataModel>
				>[1]["profile"],
				shouldLinkViaEmail: emailVerified && email.length > 0,
			});

			return { userId: user._id };
		},
	});
}
