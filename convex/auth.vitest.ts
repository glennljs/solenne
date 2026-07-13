import type { AppleProfile } from "@auth/core/providers/apple";
import { convexTest } from "convex-test";
import {
	exportJWK,
	exportPKCS8,
	generateKeyPair,
	type KeyObject,
	SignJWT,
} from "jose";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import { buildAppleAuthProfile } from "./lib/appleAuth";
import { buildGoogleAuthProfile } from "./lib/googleAuth";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

let appleTestSigningKey: KeyObject;

beforeAll(async () => {
	const keys = await generateKeyPair("RS256", { extractable: true });
	process.env.JWT_PRIVATE_KEY = await exportPKCS8(keys.privateKey);
	process.env.JWKS = JSON.stringify({
		keys: [{ use: "sig", ...(await exportJWK(keys.publicKey)) }],
	});
	process.env.CONVEX_SITE_URL ??= "https://example.convex.site";
	process.env.SITE_URL ??= "https://app.example.com";

	const appleKeys = await generateKeyPair("RS256", { extractable: true });
	appleTestSigningKey = appleKeys.privateKey as KeyObject;
	const appleJwk = await exportJWK(appleKeys.publicKey);
	appleJwk.kid = "apple-test-key";
	appleJwk.alg = "RS256";
	appleJwk.use = "sig";
	process.env.AUTH_APPLE_LOCAL_JWKS = JSON.stringify({ keys: [appleJwk] });
});

async function signAppleTestIdToken(claims: {
	sub: string;
	email?: string;
	email_verified?: boolean;
	audience: string;
}) {
	const builder = new SignJWT({
		email: claims.email,
		email_verified: claims.email_verified,
	})
		.setProtectedHeader({ alg: "RS256", kid: "apple-test-key" })
		.setSubject(claims.sub)
		.setIssuer("https://appleid.apple.com")
		.setAudience(claims.audience)
		.setIssuedAt()
		.setExpirationTime("10m");
	return builder.sign(appleTestSigningKey);
}

beforeEach(() => {
	process.env.CONVEX_SITE_URL = "https://example.convex.site";
	process.env.SITE_URL = "https://app.example.com";
	process.env.AUTH_GOOGLE_CLIENT_ID = "google-client-id";
	process.env.AUTH_GOOGLE_CLIENT_SECRET = "google-client-secret";
	process.env.AUTH_APPLE_CLIENT_ID = "apple-client-id";
	process.env.AUTH_APPLE_CLIENT_SECRET = "apple-client-secret";
	delete process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN;
});

describe("auth.signIn", () => {
	test("creates a password account and starts email verification", async () => {
		process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN = "123456";
		const t = convexTest(schema, modules);
		const startedAt = Date.now();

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
			expect(verificationCodes[0].expirationTime).toBeGreaterThanOrEqual(
				startedAt + 14 * 60 * 1000,
			);
			expect(verificationCodes[0].expirationTime).toBeLessThanOrEqual(
				startedAt + 15 * 60 * 1000 + 5000,
			);

			const user = await ctx.db.get(accounts[0].userId);
			expect(user?.email).toBe("user@example.com");
			expect(user?.emailVerificationTime).toBeUndefined();
			expect(user?.createdAt).toBeTypeOf("number");
			expect(user?.updatedAt).toBeTypeOf("number");
		});
	});

	test("generates six digit password verification codes", async () => {
		const { generatePasswordVerificationToken } = await import("./auth");
		const code = await generatePasswordVerificationToken();

		expect(code).toMatch(/^\d{6}$/);
	});

	test("verifies a password account with the matching email and manual code", async () => {
		process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN = "123456";
		const t = convexTest(schema, modules);

		await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "User@Example.com",
				password: "password123",
				flow: "signUp",
				redirectTo: "/verify-email?email=User%40Example.com&next=onboarding",
			},
		});

		const result = await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				code: "123456",
				flow: "email-verification",
			},
		});

		expect(result.tokens).not.toBeNull();

		await t.run(async (ctx) => {
			const account = await ctx.db
				.query("authAccounts")
				.withIndex("providerAndAccountId", (q) =>
					q
						.eq("provider", "password")
						.eq("providerAccountId", "user@example.com"),
				)
				.unique();
			expect(account?.emailVerified).toBe("User@Example.com");

			const user = account ? await ctx.db.get(account.userId) : null;
			expect(user?.emailVerificationTime).toBeTypeOf("number");

			const verificationCodes = account
				? await ctx.db
						.query("authVerificationCodes")
						.withIndex("accountId", (q) => q.eq("accountId", account._id))
						.take(10)
				: [];
			expect(verificationCodes).toHaveLength(0);
		});
	});

	test("rejects a correct manual code paired with the wrong email", async () => {
		const t = convexTest(schema, modules);

		process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN = "123456";
		await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				password: "password123",
				flow: "signUp",
				redirectTo: "/verify-email?email=user%40example.com&next=onboarding",
			},
		});

		process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN = "654321";
		await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "other@example.com",
				password: "password123",
				flow: "signUp",
				redirectTo: "/verify-email?email=other%40example.com&next=onboarding",
			},
		});

		await expect(
			t.action(api.auth.signIn, {
				provider: "password",
				params: {
					email: "other@example.com",
					code: "123456",
					flow: "email-verification",
				},
			}),
		).rejects.toThrow("Short verification code requires a matching `email`");
	});

	test("resending verification invalidates the prior manual code", async () => {
		const t = convexTest(schema, modules);

		process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN = "123456";
		await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				password: "password123",
				flow: "signUp",
				redirectTo: "/verify-email?email=user%40example.com&next=onboarding",
			},
		});

		process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN = "654321";
		await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				flow: "email-verification",
				redirectTo: "/verify-email?email=user%40example.com&next=onboarding",
			},
		});

		await expect(
			t.action(api.auth.signIn, {
				provider: "password",
				params: {
					email: "user@example.com",
					code: "123456",
					flow: "email-verification",
				},
			}),
		).rejects.toThrow("Could not verify code");

		const result = await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				code: "654321",
				flow: "email-verification",
			},
		});
		expect(result.tokens).not.toBeNull();
	});

	test("rejects an expired manual verification code", async () => {
		process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN = "123456";
		const t = convexTest(schema, modules);

		await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				password: "password123",
				flow: "signUp",
				redirectTo: "/verify-email?email=user%40example.com&next=onboarding",
			},
		});

		await t.run(async (ctx) => {
			const account = await ctx.db
				.query("authAccounts")
				.withIndex("providerAndAccountId", (q) =>
					q
						.eq("provider", "password")
						.eq("providerAccountId", "user@example.com"),
				)
				.unique();
			expect(account).not.toBeNull();
			const verificationCode = account
				? await ctx.db
						.query("authVerificationCodes")
						.withIndex("accountId", (q) => q.eq("accountId", account._id))
						.unique()
				: null;
			expect(verificationCode).not.toBeNull();
			if (verificationCode) {
				await ctx.db.patch(verificationCode._id, {
					expirationTime: Date.now() - 1000,
				});
			}
		});

		await expect(
			t.action(api.auth.signIn, {
				provider: "password",
				params: {
					email: "user@example.com",
					code: "123456",
					flow: "email-verification",
				},
			}),
		).rejects.toThrow("Could not verify code");
	});

	test("resets a verified password account and revokes older sessions", async () => {
		const t = convexTest(schema, modules);
		process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN = "123456";
		await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "User@Example.com",
				password: "password123",
				flow: "signUp",
				redirectTo: "/verify-email?email=user%40example.com&next=inbox",
			},
		});
		await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				code: "123456",
				flow: "email-verification",
			},
		});

		process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN = "654321";
		const startedAt = Date.now();
		const requested = await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "USER@example.com",
				flow: "reset",
				redirectTo: "/reset-password?email=user%40example.com",
			},
		});
		expect(requested.tokens).toBeNull();

		await t.run(async (ctx) => {
			const account = await ctx.db
				.query("authAccounts")
				.withIndex("providerAndAccountId", (q) =>
					q
						.eq("provider", "password")
						.eq("providerAccountId", "user@example.com"),
				)
				.unique();
			expect(account).not.toBeNull();
			if (!account) return;
			const code = await ctx.db
				.query("authVerificationCodes")
				.withIndex("accountId", (q) => q.eq("accountId", account._id))
				.unique();
			expect(code?.provider).toBe("password-reset");
			expect(code?.expirationTime).toBeGreaterThanOrEqual(
				startedAt + 14 * 60 * 1000,
			);
			await ctx.db.insert("authSessions", {
				userId: account.userId,
				expirationTime: Date.now() + 60_000,
			});
		});

		const reset = await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				code: "654321",
				newPassword: "new-password-123",
				flow: "reset-verification",
			},
		});
		expect(reset.tokens).not.toBeNull();

		await expect(
			t.action(api.auth.signIn, {
				provider: "password",
				params: {
					email: "user@example.com",
					password: "password123",
					flow: "signIn",
				},
			}),
		).rejects.toThrow("InvalidSecret");
		const signedIn = await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				password: "new-password-123",
				flow: "signIn",
			},
		});
		expect(signedIn.tokens).not.toBeNull();

		await t.run(async (ctx) => {
			const account = await ctx.db
				.query("authAccounts")
				.withIndex("providerAndAccountId", (q) =>
					q
						.eq("provider", "password")
						.eq("providerAccountId", "user@example.com"),
				)
				.unique();
			const sessions = account
				? await ctx.db
						.query("authSessions")
						.withIndex("userId", (q) => q.eq("userId", account.userId))
						.take(10)
				: [];
			// Reset leaves its new session; the final sign-in above adds one more.
			expect(sessions).toHaveLength(2);
		});
	});

	test("changes a password for the authenticated account and preserves its session", async () => {
		const t = convexTest(schema, modules);
		process.env.SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN = "123456";
		await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				password: "password123",
				flow: "signUp",
				redirectTo: "/verify-email?email=user%40example.com&next=inbox",
			},
		});
		await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "user@example.com",
				code: "123456",
				flow: "email-verification",
			},
		});

		const seeded = await t.run(async (ctx) => {
			const account = await ctx.db
				.query("authAccounts")
				.withIndex("providerAndAccountId", (q) =>
					q
						.eq("provider", "password")
						.eq("providerAccountId", "user@example.com"),
				)
				.unique();
			if (!account) throw new Error("Expected password account");
			const sessions = await ctx.db
				.query("authSessions")
				.withIndex("userId", (q) => q.eq("userId", account.userId))
				.take(10);
			const currentSession = sessions[0];
			if (!currentSession) throw new Error("Expected auth session");
			const otherSessionId = await ctx.db.insert("authSessions", {
				userId: account.userId,
				expirationTime: Date.now() + 60_000,
			});
			return {
				userId: account.userId,
				currentSessionId: currentSession._id,
				otherSessionId,
			};
		});
		const authed = t.withIdentity({
			subject: `${seeded.userId}|${seeded.currentSessionId}`,
			tokenIdentifier: `test|${seeded.userId}`,
		});

		expect(await authed.query(api.auth.getPasswordCapabilities, {})).toEqual({
			canChangePassword: true,
		});
		await authed.action(api.auth.changePassword, {
			currentPassword: "password123",
			newPassword: "changed-password-123",
		});

		await t.run(async (ctx) => {
			expect(await ctx.db.get(seeded.currentSessionId)).not.toBeNull();
			expect(await ctx.db.get(seeded.otherSessionId)).toBeNull();
		});
		await expect(
			t.action(api.auth.signIn, {
				provider: "password",
				params: {
					email: "user@example.com",
					password: "password123",
					flow: "signIn",
				},
			}),
		).rejects.toThrow("InvalidSecret");
		expect(
			(
				await t.action(api.auth.signIn, {
					provider: "password",
					params: {
						email: "user@example.com",
						password: "changed-password-123",
						flow: "signIn",
					},
				})
			).tokens,
		).not.toBeNull();
	});

	test("reports no password capability for an OAuth-only account", async () => {
		const t = convexTest(schema, modules);
		const seeded = await t.run(async (ctx) => {
			const userId = await ctx.db.insert("users", {
				email: "oauth@example.com",
				emailVerificationTime: Date.now(),
			});
			await ctx.db.insert("authAccounts", {
				userId,
				provider: "google",
				providerAccountId: "google-account",
			});
			const sessionId = await ctx.db.insert("authSessions", {
				userId,
				expirationTime: Date.now() + 60_000,
			});
			return { userId, sessionId };
		});
		const authed = t.withIdentity({
			subject: `${seeded.userId}|${seeded.sessionId}`,
			tokenIdentifier: `test|${seeded.userId}`,
		});

		expect(await authed.query(api.auth.getPasswordCapabilities, {})).toEqual({
			canChangePassword: false,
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

	test("omits apple oauth provider when env vars are absent", async () => {
		process.env.AUTH_GOOGLE_CLIENT_ID = "google-client-id";
		process.env.AUTH_GOOGLE_CLIENT_SECRET = "google-client-secret";
		delete process.env.GOOGLE_CLIENT_ID;
		delete process.env.GOOGLE_CLIENT_SECRET;
		delete process.env.AUTH_APPLE_CLIENT_ID;
		delete process.env.AUTH_APPLE_CLIENT_SECRET;
		delete process.env.AUTH_APPLE_IOS_BUNDLE_ID;
		const { buildOptionalOAuthProviders } = await import("./auth");
		const providers = buildOptionalOAuthProviders();

		expect(providers.map((provider) => provider.id)).toEqual(["google"]);
	});

	test("starts apple oauth redirect when env vars are present", async () => {
		const t = convexTest(schema, modules);

		const result = await t.action(api.auth.signIn, {
			provider: "apple",
			params: {
				redirectTo: "/onboarding?invite=handoff_123",
			},
		});

		expect(result.redirect).toContain(
			"https://example.convex.site/api/auth/signin/apple",
		);
		expect(result.redirect).toContain(
			"redirectTo=%2Fonboarding%3Finvite%3Dhandoff_123",
		);
		expect(result.verifier).toBeTypeOf("string");
	});

	test("allows mobile apple oauth callback redirect", async () => {
		const t = convexTest(schema, modules);

		const result = await t.action(api.auth.signIn, {
			provider: "apple",
			params: {
				redirectTo: "solenne://auth-callback?next=onboarding",
			},
		});

		expect(result.redirect).toContain(
			"redirectTo=solenne%3A%2F%2Fauth-callback%3Fnext%3Donboarding",
		);
		expect(result.verifier).toBeTypeOf("string");
	});

	test("apple-native creates and links an account from a verified idToken", async () => {
		const t = convexTest(schema, modules);
		const audience = "apple-client-id";
		const idToken = await signAppleTestIdToken({
			sub: "001234.abcdef.5678",
			email: "Apple.User@Example.com",
			email_verified: true,
			audience,
		});

		const result = await t.action(api.auth.signIn, {
			provider: "apple-native",
			params: {
				idToken,
				firstName: "Apple",
				lastName: "User",
			},
		});

		expect(result.tokens).not.toBeNull();

		await t.run(async (ctx) => {
			const accounts = await ctx.db
				.query("authAccounts")
				.withIndex("providerAndAccountId", (q) =>
					q
						.eq("provider", "apple-native")
						.eq("providerAccountId", "001234.abcdef.5678"),
				)
				.take(10);
			expect(accounts).toHaveLength(1);
			const user = await ctx.db.get(accounts[0].userId);
			expect(user?.email).toBe("apple.user@example.com");
			expect(user?.name).toBe("Apple User");
			expect(user?.emailVerificationTime).toBeTypeOf("number");
		});
	});

	test("apple-native rejects an idToken with the wrong audience", async () => {
		const t = convexTest(schema, modules);
		const idToken = await signAppleTestIdToken({
			sub: "001234.wrong.aud",
			email: "wrong@example.com",
			email_verified: true,
			audience: "some-other-client",
		});

		await expect(
			t.action(api.auth.signIn, {
				provider: "apple-native",
				params: { idToken },
			}),
		).rejects.toThrow();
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

describe("password auth email rendering", () => {
	test("escapes reset email HTML and includes expiry guidance", async () => {
		const { renderPasswordResetEmail } = await import("./auth");
		const email = renderPasswordResetEmail({
			token: "123<456",
			url: "https://app.example.com/reset-password?value=<unsafe>",
		});

		expect(email.subject).toBe("Reset your Solenne password");
		expect(email.html).not.toContain("<unsafe>");
		expect(email.html).toContain("123&lt;456");
		expect(email.text).toContain("expires in 15 minutes");
		expect(email.text).toContain("password has not changed");
	});

	test("renders the password changed security notice without secrets", async () => {
		const { renderPasswordChangedEmail } = await import("./auth");
		const email = renderPasswordChangedEmail();

		expect(email.subject).toBe("Your Solenne password was changed");
		expect(email.text).toContain("support@solenne.life");
		expect(email.text.toLowerCase()).not.toContain("code");
	});
});

describe("buildAppleAuthProfile", () => {
	const appleProfileWithEmail = {
		aud: "client-id",
		email: "User@Example.com",
		email_verified: "true",
		exp: 1,
		iat: 1,
		iss: "https://appleid.apple.com",
		is_private_email: false,
		nonce: "nonce",
		nonce_supported: true,
		real_user_status: 2,
		sub: "apple-user-123",
		transfer_sub: "transfer",
		at_hash: "hash",
		auth_time: 1,
		user: {
			name: {
				firstName: "User",
				lastName: "Example",
			},
			email: "User@Example.com",
		},
	} satisfies AppleProfile;

	test("normalizes the Apple email and preserves verified profile fields", () => {
		expect(buildAppleAuthProfile(appleProfileWithEmail)).toEqual({
			id: "apple-user-123",
			name: "User Example",
			email: "user@example.com",
			emailVerified: true,
		});
	});

	test("handles Apple profiles without email on repeat authorization", () => {
		expect(
			buildAppleAuthProfile({
				aud: "client-id",
				email_verified: "true",
				exp: 1,
				iat: 1,
				iss: "https://appleid.apple.com",
				is_private_email: false,
				nonce: "nonce",
				nonce_supported: true,
				real_user_status: 2,
				sub: "apple-user-123",
				transfer_sub: "transfer",
				at_hash: "hash",
				auth_time: 1,
			} as AppleProfile),
		).toEqual({
			id: "apple-user-123",
			name: "Apple user",
			emailVerified: false,
		});
	});

	test("produces a schema-valid user payload for Apple OAuth signup", async () => {
		const t = convexTest(schema, modules);
		const {
			id: _providerAccountId,
			emailVerified,
			...profile
		} = buildAppleAuthProfile(appleProfileWithEmail);

		await t.run(async (ctx) => {
			const userId = await ctx.db.insert("users", {
				...(emailVerified ? { emailVerificationTime: Date.now() } : null),
				...profile,
			});
			const user = await ctx.db.get(userId);
			expect(user?.name).toBe("User Example");
			expect(user?.email).toBe("user@example.com");
			expect(user?.image).toBeUndefined();
			expect(user?.emailVerificationTime).toBeTypeOf("number");
		});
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
