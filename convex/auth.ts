import { ConvexCredentials } from "@convex-dev/auth/providers/ConvexCredentials";
import { Password } from "@convex-dev/auth/providers/Password";
import {
	type GenericActionCtxWithAuthConfig,
	convexAuth,
	createAccount,
	retrieveAccount,
} from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import { deleteAuthStateForUser } from "./lib/account_deletion";
import type { Value } from "convex/values";
import { v } from "convex/values";

const passwordCrypto = (
	Password() as unknown as {
		options?: {
			crypto?: {
				hashSecret: (secret: string) => Promise<string>;
				verifySecret: (secret: string, hash: string) => Promise<boolean>;
			};
		};
	}
).options?.crypto;

function validatePasswordRequirements(password: string) {
	if (!password || password.length < 8) {
		throw new Error("Invalid password");
	}
}

function getStringParam(
	params: Partial<Record<string, Value | undefined>>,
	key: string,
) {
	const value = params[key];
	return typeof value === "string" ? value.trim() : "";
}

function normalizeEmail(email: string) {
	return email.trim().toLowerCase();
}

function getPasswordProfile(params: Partial<Record<string, Value | undefined>>) {
	return {
		email: normalizeEmail(getStringParam(params, "email")),
	};
}

export const repairOrphanedPasswordAccount = internalMutation({
	args: { email: v.string() },
	handler: async (ctx, args) => {
		const email = normalizeEmail(args.email);
		const account = await ctx.db
			.query("authAccounts")
			.withIndex("providerAndAccountId", (q) =>
				q.eq("provider", "password").eq("providerAccountId", email),
			)
			.unique();

		if (!account) {
			return { existingAccount: false, repaired: false };
		}

		const user = await ctx.db.get(account.userId);
		if (user) {
			return { existingAccount: true, repaired: false };
		}

		await deleteAuthStateForUser(ctx, account.userId);
		return { existingAccount: false, repaired: true };
	},
});

const passwordProvider = ConvexCredentials({
	id: "password",
	crypto: passwordCrypto,
	authorize: async (
		params: Partial<Record<string, Value | undefined>>,
		ctx: GenericActionCtxWithAuthConfig<any>,
	) => {
		const flow = getStringParam(params, "flow");
		const profile = getPasswordProfile(params);
		const passwordValue = params.password;
		const password =
			typeof passwordValue === "string" ? passwordValue : undefined;

		if (!profile.email) {
			throw new Error("Missing `email` param");
		}

		if (flow === "signUp") {
			if (password === undefined) {
				throw new Error("Missing `password` param for `signUp` flow");
			}
			validatePasswordRequirements(password);
			const repairResult: {
				existingAccount: boolean;
				repaired: boolean;
			} = await ctx.runMutation(internal.auth.repairOrphanedPasswordAccount, {
				email: profile.email,
			});
			if (repairResult.existingAccount) {
				throw new Error("Account already exists");
			}
			const created = await createAccount(ctx, {
				provider: "password",
				account: { id: profile.email, secret: password },
				profile,
				shouldLinkViaEmail: false,
				shouldLinkViaPhone: false,
			});
			if (!created.user) {
				throw new Error("Account unavailable");
			}
			return { userId: created.user._id };
		}

		if (flow === "signIn") {
			if (password === undefined) {
				throw new Error("Missing `password` param for `signIn` flow");
			}
			try {
				const retrieved = await retrieveAccount(ctx, {
					provider: "password",
					account: { id: profile.email, secret: password },
				});
				if (!retrieved.user) {
					throw new Error("Invalid credentials");
				}
				return { userId: retrieved.user._id };
			} catch (error) {
				const message =
					error instanceof Error ? error.message : String(error ?? "");
				if (
					message === "InvalidAccountId" ||
					message === "InvalidSecret" ||
					message === "Invalid credentials"
				) {
					throw new Error("Invalid credentials");
				}
				if (message === "TooManyFailedAttempts") {
					throw new Error(
						"Too many failed sign in attempts. Please wait and try again.",
					);
				}
				throw error;
			}
		}

		throw new Error(
			'Missing `flow` param, it must be one of "signUp" or "signIn"!',
		);
	},
});

export const { auth, signIn, signOut, store } = convexAuth({
	providers: [passwordProvider],
	callbacks: {
		afterUserCreatedOrUpdated: async (ctx, args) => {
			const now = Date.now();
			const patch: { createdAt?: number; updatedAt: number } = {
				updatedAt: now,
			};
			if (args.existingUserId === null) {
				patch.createdAt = now;
			}
			await ctx.db.patch(args.userId, patch);
		},
	},
});
