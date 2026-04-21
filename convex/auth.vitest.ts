import { convexTest } from "convex-test";
import { exportJWK, exportPKCS8, generateKeyPair } from "jose";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { api } from "./_generated/api";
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
});
