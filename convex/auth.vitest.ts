import { convexTest } from "convex-test";
import { exportJWK, exportPKCS8, generateKeyPair } from "jose";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import { buildGoogleAuthProfile } from "./lib/googleAuth";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

beforeAll(async () => {
	const keys = await generateKeyPair("RS256", { extractable: true });
	process.env.JWT_PRIVATE_KEY = await exportPKCS8(keys.privateKey);
	process.env.JWKS = JSON.stringify({
		keys: [{ use: "sig", ...(await exportJWK(keys.publicKey)) }],
	});
	process.env.CONVEX_SITE_URL ??= "https://example.convex.site";
	process.env.SITE_URL ??= "https://app.example.com";
});

beforeEach(() => {
	process.env.CONVEX_SITE_URL = "https://example.convex.site";
	process.env.SITE_URL = "https://app.example.com";
	process.env.AUTH_GOOGLE_CLIENT_ID = "google-client-id";
	process.env.AUTH_GOOGLE_CLIENT_SECRET = "google-client-secret";
});

describe("auth.signIn", () => {
	test("creates a password account and starts email verification", async () => {
		const t = convexTest(schema, modules);

		const result = await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "User@Example.com",
				password: "password123",
				flow: "signUp",
				redirectTo: "/verify-email?email=user%40example.com&next=onboarding",
			},
		});

		expect(result.started).toBeUndefined();
		expect(result.tokens).toBeNull();

		await t.run(async (ctx) => {
			const accounts = await ctx.db
				.query("authAccounts")
				.withIndex("providerAndAccountId", (q) =>
					q
						.eq("provider", "password")
						.eq("providerAccountId", "user@example.com"),
				)
				.take(10);
			expect(accounts).toHaveLength(1);
			expect(accounts[0].emailVerified).toBeUndefined();

			const verificationCodes = await ctx.db
				.query("authVerificationCodes")
				.withIndex("accountId", (q) => q.eq("accountId", accounts[0]._id))
				.take(10);
			expect(verificationCodes).toHaveLength(1);
			expect(verificationCodes[0].provider).toBe("password-verification");
			expect(verificationCodes[0].emailVerified).toBe("User@Example.com");

			const user = await ctx.db.get(accounts[0].userId);
			expect(user?.email).toBe("user@example.com");
			expect(user?.emailVerificationTime).toBeUndefined();
			expect(user?.createdAt).toBeTypeOf("number");
			expect(user?.updatedAt).toBeTypeOf("number");
		});
	});

	test("rejects password sign-up for an email already registered with Google", async () => {
		const t = convexTest(schema, modules);

		await t.run(async (ctx) => {
			const userId = await ctx.db.insert("users", {
				email: "user@example.com",
				emailVerificationTime: Date.now(),
				createdAt: Date.now(),
				updatedAt: Date.now(),
			});
			await ctx.db.insert("authAccounts", {
				userId,
				provider: "google",
				providerAccountId: "google-user-123",
				emailVerified: "user@example.com",
			});
		});

		const signUp = t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "User@Example.com",
				password: "password123",
				flow: "signUp",
				redirectTo: "/verify-email?email=user%40example.com&next=onboarding",
			},
		});
		await expect(signUp).rejects.toThrow(
			"Email already uses Google or SSO sign-in",
		);

		await t.run(async (ctx) => {
			const passwordAccounts = await ctx.db
				.query("authAccounts")
				.withIndex("providerAndAccountId", (q) =>
					q
						.eq("provider", "password")
						.eq("providerAccountId", "user@example.com"),
				)
				.take(10);
			expect(passwordAccounts).toHaveLength(0);
		});
	});

	test("starts google oauth redirect", async () => {
		const t = convexTest(schema, modules);

		const result = await t.action(api.auth.signIn, {
			provider: "google",
			params: {
				redirectTo: "/onboarding?invite=handoff_123",
			},
		});

		expect(result.redirect).toContain(
			"https://example.convex.site/api/auth/signin/google",
		);
		expect(result.redirect).toContain(
			"redirectTo=%2Fonboarding%3Finvite%3Dhandoff_123",
		);
		expect(result.verifier).toBeTypeOf("string");
	});

	test("allows mobile google oauth callback redirect", async () => {
		const t = convexTest(schema, modules);

		const result = await t.action(api.auth.signIn, {
			provider: "google",
			params: {
				redirectTo: "solenne://auth-callback?next=onboarding",
			},
		});

		expect(result.redirect).toContain(
			"redirectTo=solenne%3A%2F%2Fauth-callback%3Fnext%3Donboarding",
		);
		expect(result.verifier).toBeTypeOf("string");
	});
});

describe("buildGoogleAuthProfile", () => {
	test("normalizes the Google email and preserves verified profile fields", () => {
		expect(
			buildGoogleAuthProfile({
				aud: "client-id",
				azp: "client-id",
				email: "User@Example.com",
				email_verified: true,
				exp: 1,
				given_name: "User",
				iat: 1,
				iss: "https://accounts.google.com",
				name: "User Example",
				picture: "https://example.com/avatar.png",
				sub: "google-user-123",
			}),
		).toEqual({
			id: "google-user-123",
			name: "User Example",
			email: "user@example.com",
			image: "https://example.com/avatar.png",
			emailVerified: true,
		});
	});
});
