/// <reference types="vite/client" />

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
});

beforeEach(() => {
	process.env.CONVEX_SITE_URL = "https://example.convex.site";
});

describe("auth.signIn", () => {
	test("creates a password account", async () => {
		const t = convexTest(schema, modules);

		const result = await t.action(api.auth.signIn, {
			provider: "password",
			params: {
				email: "User@Example.com",
				password: "password123",
				flow: "signUp",
			},
		});

		expect(result.tokens).toBeTruthy();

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

			const user = await ctx.db.get(accounts[0].userId);
			expect(user?.email).toBe("user@example.com");
			expect(user?.createdAt).toBeTypeOf("number");
			expect(user?.updatedAt).toBeTypeOf("number");
		});
	});
});
