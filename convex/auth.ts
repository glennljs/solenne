import Apple from "@auth/core/providers/apple";
import Google from "@auth/core/providers/google";
import { Email } from "@convex-dev/auth/providers/Email";
import { Password } from "@convex-dev/auth/providers/Password";
import {
	convexAuth,
	type EmailConfig,
	type GenericActionCtxWithAuthConfig,
	getAuthSessionId,
	getAuthUserId,
	invalidateSessions,
	modifyAccountCredentials,
	retrieveAccount,
} from "@convex-dev/auth/server";
import { Resend } from "@convex-dev/resend";
import { EMAIL_VERIFICATION_CODE_LENGTH } from "@solenne/constants";
import { ConvexError, v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { DataModel, Id } from "./_generated/dataModel";
import {
	action,
	env,
	internalQuery,
	type MutationCtx,
	query,
} from "./_generated/server";
import { buildAppleAuthProfile } from "./lib/appleAuth";
import {
	type AppleNativeProviderOptions,
	appleNativeCredentialsProvider,
} from "./lib/appleNativeAuth";
import { normalizeEmailAddress } from "./lib/email_addresses";
import { getNoreplyFromAddress, getSupportEmail } from "./lib/email_config";
import { buildGoogleAuthProfile } from "./lib/googleAuth";
import { syncHouseholdMemberProfilesForUser } from "./lib/householdMemberProfiles";
import { escapeHtml } from "./lib/html";

const isTestEnv =
	process.env.VITEST === "true" || process.env.NODE_ENV === "test";

const resend = new Resend(components.resend, {
	testMode: !env.RESEND_API_KEY,
});

const PASSWORD_VERIFICATION_MAX_AGE_SECONDS = 15 * 60;
const PASSWORD_VERIFICATION_CODE_DIGITS = EMAIL_VERIFICATION_CODE_LENGTH;
const PASSWORD_VERIFICATION_CODE_PATTERN = new RegExp(
	`^\\d{${PASSWORD_VERIFICATION_CODE_DIGITS}}$`,
);
const PASSWORD_VERIFICATION_CODE_LIMIT =
	10 ** PASSWORD_VERIFICATION_CODE_DIGITS;
const PASSWORD_VERIFICATION_CODE_REJECTION_LIMIT =
	Math.floor(2 ** 32 / PASSWORD_VERIFICATION_CODE_LIMIT) *
	PASSWORD_VERIFICATION_CODE_LIMIT;
const TEST_PASSWORD_VERIFICATION_TOKEN_ENV =
	"SOLENNE_TEST_PASSWORD_VERIFICATION_TOKEN";

export async function generatePasswordVerificationToken() {
	const testToken = process.env[TEST_PASSWORD_VERIFICATION_TOKEN_ENV];
	if (isTestEnv && testToken !== undefined) {
		if (!PASSWORD_VERIFICATION_CODE_PATTERN.test(testToken)) {
			throw new Error(
				`${TEST_PASSWORD_VERIFICATION_TOKEN_ENV} must be a ${PASSWORD_VERIFICATION_CODE_DIGITS}-digit code`,
			);
		}
		return testToken;
	}

	const buffer = new Uint32Array(1);
	while (true) {
		crypto.getRandomValues(buffer);
		const value = buffer[0];
		if (value < PASSWORD_VERIFICATION_CODE_REJECTION_LIMIT) {
			return String(value % PASSWORD_VERIFICATION_CODE_LIMIT).padStart(
				PASSWORD_VERIFICATION_CODE_DIGITS,
				"0",
			);
		}
	}
}

export function validatePasswordRequirements(password: string) {
	if (!password || password.length < 8) {
		throw new Error("Invalid password");
	}
}

function getPasswordProfile(params: Record<string, unknown>) {
	const email = typeof params.email === "string" ? params.email : "";
	return {
		email: normalizeEmailAddress(email),
	};
}

async function uniqueUserWithVerifiedEmail(ctx: MutationCtx, email: string) {
	const users = await ctx.db
		.query("users")
		.withIndex("email", (query) => query.eq("email", email))
		.filter((query) =>
			query.neq(query.field("emailVerificationTime"), undefined),
		)
		.take(2);
	return users.length === 1 ? users[0] : null;
}

async function uniqueUserWithVerifiedPhone(ctx: MutationCtx, phone: string) {
	const users = await ctx.db
		.query("users")
		.withIndex("phone", (query) => query.eq("phone", phone))
		.filter((query) =>
			query.neq(query.field("phoneVerificationTime"), undefined),
		)
		.take(2);
	return users.length === 1 ? users[0] : null;
}

async function hasNonPasswordAuthAccount(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	const accounts = await ctx.db
		.query("authAccounts")
		.withIndex("userIdAndProvider", (query) => query.eq("userId", userId))
		.take(10);
	return accounts.some((account) => account.provider !== "password");
}

const sendPasswordVerificationRequest = (async (...args: unknown[]) => {
	const [{ identifier, url, token }, ctx] = args as [
		Parameters<EmailConfig<DataModel>["sendVerificationRequest"]>[0],
		GenericActionCtxWithAuthConfig<DataModel>,
	];
	if (isTestEnv) {
		return;
	}
	const safeUrl = escapeHtml(url);
	const safeToken = escapeHtml(token);
	await resend.sendEmail(ctx, {
		from: getNoreplyFromAddress(),
		to: identifier,
		subject: "Verify your email for Solenne",
		html: `<p>Verify your email to continue with Solenne.</p><p>Enter this code in Solenne: <strong>${safeToken}</strong></p><p>This code expires in 15 minutes.</p><p>Or open this link: <a href="${safeUrl}">${safeUrl}</a></p>`,
		text: `Verify your email for Solenne.\n\nEnter this code in Solenne: ${token}\n\nThis code expires in 15 minutes.\n\nOr open this link: ${url}`,
	});
}) satisfies EmailConfig<DataModel>["sendVerificationRequest"];

export function renderPasswordResetEmail({
	token,
	url,
}: {
	token: string;
	url: string;
}) {
	const safeUrl = escapeHtml(url);
	const safeToken = escapeHtml(token);
	return {
		subject: "Reset your Solenne password",
		html: `<p>We received a request to reset your Solenne password.</p><p>Enter this code in Solenne: <strong>${safeToken}</strong></p><p>This code expires in 15 minutes. Requesting another code makes this one stop working.</p><p>Or continue here: <a href="${safeUrl}">${safeUrl}</a></p><p>If you didn't request this, you can ignore this email. Your password has not changed.</p>`,
		text: `We received a request to reset your Solenne password.\n\nEnter this code in Solenne: ${token}\n\nThis code expires in 15 minutes. Requesting another code makes this one stop working.\n\nOr continue here: ${url}\n\nIf you didn't request this, you can ignore this email. Your password has not changed.`,
	};
}

export function renderPasswordChangedEmail() {
	const supportEmail = getSupportEmail();
	const safeSupportEmail = escapeHtml(supportEmail);
	return {
		subject: "Your Solenne password was changed",
		html: `<p>Your Solenne password was changed.</p><p>If you made this change, no further action is needed.</p><p>If you didn't make this change, reset your password immediately from Solenne and contact us at <a href="mailto:${safeSupportEmail}">${safeSupportEmail}</a>.</p>`,
		text: `Your Solenne password was changed.\n\nIf you made this change, no further action is needed.\n\nIf you didn't make this change, reset your password immediately from Solenne and contact us at ${supportEmail}.`,
	};
}

const sendPasswordResetRequest = (async (...args: unknown[]) => {
	const [{ identifier, url, token }, ctx] = args as [
		Parameters<EmailConfig<DataModel>["sendVerificationRequest"]>[0],
		GenericActionCtxWithAuthConfig<DataModel>,
	];
	if (isTestEnv) return;
	await resend.sendEmail(ctx, {
		from: getNoreplyFromAddress(),
		to: identifier,
		...renderPasswordResetEmail({ token, url }),
	});
}) satisfies EmailConfig<DataModel>["sendVerificationRequest"];

async function sendPasswordChangedNotice(
	ctx: Parameters<typeof resend.sendEmail>[0],
	email: string,
) {
	if (isTestEnv) return;
	try {
		await resend.sendEmail(ctx, {
			from: getNoreplyFromAddress(),
			to: email,
			...renderPasswordChangedEmail(),
		});
	} catch {
		console.error("Password changed security email could not be queued");
	}
}

const passwordVerificationEmail = Email({
	id: "password-verification",
	maxAge: PASSWORD_VERIFICATION_MAX_AGE_SECONDS,
	generateVerificationToken: generatePasswordVerificationToken,
	authorize: async (params, account) => {
		if (typeof params.email !== "string") {
			throw new Error(
				"Token verification requires an `email` in params of `signIn`.",
			);
		}
		if (account.providerAccountId !== normalizeEmailAddress(params.email)) {
			throw new Error(
				"Short verification code requires a matching `email` in params of `signIn`.",
			);
		}
	},
	sendVerificationRequest: sendPasswordVerificationRequest,
});

const passwordResetEmail = Email({
	id: "password-reset",
	maxAge: PASSWORD_VERIFICATION_MAX_AGE_SECONDS,
	generateVerificationToken: generatePasswordVerificationToken,
	authorize: async (params, account) => {
		if (typeof params.email !== "string") {
			throw new Error(
				"Password reset requires an `email` in params of `signIn`.",
			);
		}
		if (account.providerAccountId !== normalizeEmailAddress(params.email)) {
			throw new Error("Password reset code does not match this email.");
		}
	},
	sendVerificationRequest: sendPasswordResetRequest,
});

const basePasswordProvider = Password({
	profile: getPasswordProfile,
	validatePasswordRequirements,
	verify: passwordVerificationEmail,
	reset: passwordResetEmail,
});

const basePasswordAuthorize = basePasswordProvider.authorize;
const passwordProvider = {
	...basePasswordProvider,
	authorize: async (
		params: Parameters<typeof basePasswordAuthorize>[0],
		ctx: Parameters<typeof basePasswordAuthorize>[1],
	) => {
		const result = await basePasswordAuthorize(params, ctx);
		if (
			params.flow === "reset-verification" &&
			result !== null &&
			typeof params.email === "string"
		) {
			await sendPasswordChangedNotice(ctx, normalizeEmailAddress(params.email));
		}
		return result;
	},
};

export function buildOptionalOAuthProviders(
	options: { appleNative?: AppleNativeProviderOptions } = {},
) {
	const googleAuthClientId = env.AUTH_GOOGLE_CLIENT_ID ?? env.GOOGLE_CLIENT_ID;
	const googleAuthClientSecret =
		env.AUTH_GOOGLE_CLIENT_SECRET ?? env.GOOGLE_CLIENT_SECRET;
	const appleAuthClientId = env.AUTH_APPLE_CLIENT_ID;
	const appleAuthClientSecret = env.AUTH_APPLE_CLIENT_SECRET;
	const appleNativeBundleId = env.AUTH_APPLE_IOS_BUNDLE_ID;
	const hasAppleNativeAudience = Boolean(
		appleAuthClientId ?? appleNativeBundleId,
	);

	return [
		...(googleAuthClientId && googleAuthClientSecret
			? [
					Google({
						clientId: googleAuthClientId,
						clientSecret: googleAuthClientSecret,
						allowDangerousEmailAccountLinking: true,
						profile: buildGoogleAuthProfile,
					}),
				]
			: []),
		...(appleAuthClientId && appleAuthClientSecret
			? [
					Apple({
						clientId: appleAuthClientId,
						clientSecret: appleAuthClientSecret,
						allowDangerousEmailAccountLinking: true,
						profile: buildAppleAuthProfile,
					}),
				]
			: []),
		...(hasAppleNativeAudience
			? [appleNativeCredentialsProvider(options.appleNative)]
			: []),
	];
}

const mobileAuthRedirectScheme = env.AUTH_MOBILE_REDIRECT_SCHEME ?? "solenne";

async function redirect({ redirectTo }: { redirectTo: string }) {
	const siteUrl = env.SITE_URL;

	try {
		const url = new URL(redirectTo);
		const isSiteUrl =
			siteUrl !== undefined &&
			redirectTo.startsWith(siteUrl) &&
			["/", "?", "#", undefined].includes(redirectTo[siteUrl.length]);
		const isMobileAuthCallback =
			url.protocol === `${mobileAuthRedirectScheme}:` &&
			(url.hostname === "auth-callback" || url.pathname === "/auth-callback");

		if (isSiteUrl || isMobileAuthCallback) {
			return redirectTo;
		}
	} catch {
		if (
			siteUrl !== undefined &&
			(redirectTo.startsWith("/") || redirectTo.startsWith("?"))
		) {
			return new URL(redirectTo, siteUrl).toString();
		}
	}

	throw new Error(
		`Invalid \`redirectTo\` ${redirectTo} for configured SITE_URL: ${siteUrl}`,
	);
}

export const { auth, signIn, signOut, store } = convexAuth({
	providers: [...buildOptionalOAuthProviders(), passwordProvider],
	callbacks: {
		redirect,
		createOrUpdateUser: async (ctx, args) => {
			const now = Date.now();
			const linkArgs = args as typeof args & {
				shouldLinkViaEmail?: boolean;
				shouldLinkViaPhone?: boolean;
			};
			const {
				emailVerified: profileEmailVerified,
				phoneVerified: profilePhoneVerified,
				...profile
			} = args.profile;
			const emailVerified =
				profileEmailVerified ??
				((args.provider.type === "oauth" || args.provider.type === "oidc") &&
					args.provider.allowDangerousEmailAccountLinking !== false);
			const phoneVerified = profilePhoneVerified ?? false;
			const shouldLinkViaEmail =
				(linkArgs.shouldLinkViaEmail ?? args.shouldLink ?? false) ||
				emailVerified ||
				args.provider.type === "email";
			const shouldLinkViaPhone =
				(linkArgs.shouldLinkViaPhone ?? false) ||
				phoneVerified ||
				args.provider.type === "phone";

			let userId = args.existingUserId;
			if (userId === null) {
				const profileEmail =
					typeof profile.email === "string"
						? normalizeEmailAddress(profile.email)
						: null;
				const existingUserWithVerifiedEmail =
					profileEmail !== null && shouldLinkViaEmail
						? await uniqueUserWithVerifiedEmail(
								ctx as MutationCtx,
								profileEmail,
							)
						: null;
				if (
					args.type === "credentials" &&
					args.provider.id === "password" &&
					existingUserWithVerifiedEmail !== null &&
					(await hasNonPasswordAuthAccount(
						ctx as MutationCtx,
						existingUserWithVerifiedEmail._id,
					))
				) {
					throw new Error("Email already uses Google or SSO sign-in");
				}

				const existingUserWithVerifiedPhone =
					typeof profile.phone === "string" && shouldLinkViaPhone
						? await uniqueUserWithVerifiedPhone(
								ctx as MutationCtx,
								profile.phone,
							)
						: null;

				if (
					existingUserWithVerifiedEmail !== null &&
					existingUserWithVerifiedPhone !== null
				) {
					userId = null;
				} else if (existingUserWithVerifiedEmail !== null) {
					userId = existingUserWithVerifiedEmail._id;
				} else if (existingUserWithVerifiedPhone !== null) {
					userId = existingUserWithVerifiedPhone._id;
				}
			}

			const existingOrLinkedUserId = userId;
			const userData = {
				...(emailVerified ? { emailVerificationTime: now } : null),
				...(phoneVerified ? { phoneVerificationTime: now } : null),
				...profile,
			};
			let didCreateUser = false;
			if (userId !== null) {
				await ctx.db.patch(userId, userData);
			} else {
				userId = await ctx.db.insert("users", userData);
				didCreateUser = true;
			}
			const user = await ctx.db.get(userId);
			const patch: {
				createdAt?: number;
				email?: string;
				updatedAt: number;
			} = {
				updatedAt: now,
			};
			if (args.existingUserId === null) {
				patch.createdAt = now;
			}
			if (typeof user?.email === "string") {
				patch.email = normalizeEmailAddress(user.email);
			}
			if (existingOrLinkedUserId !== null) {
				delete patch.createdAt;
			}
			await ctx.db.patch(userId, patch);
			await syncHouseholdMemberProfilesForUser(ctx, userId);
			if (didCreateUser) {
				const signupAlert: {
					userId: Id<"users">;
					email?: string;
					name?: string;
					providerId: string;
					createdAt: number;
				} = {
					userId,
					providerId: args.provider.id,
					createdAt: now,
				};
				if (typeof user?.email === "string") {
					signupAlert.email = user.email;
				}
				if (typeof user?.name === "string") {
					signupAlert.name = user.name;
				}
				await ctx.scheduler.runAfter(
					0,
					internal.owner_alerts.sendSignupAlert,
					signupAlert,
				);
			}
			return userId;
		},
	},
});

export const getPasswordCapabilities = query({
	args: {},
	returns: v.object({ canChangePassword: v.boolean() }),
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) throw new ConvexError("Not authenticated");
		const account = await ctx.db
			.query("authAccounts")
			.withIndex("userIdAndProvider", (q) =>
				q.eq("userId", userId).eq("provider", "password"),
			)
			.unique();
		return { canChangePassword: account !== null };
	},
});

export const getPasswordAccountForChange = internalQuery({
	args: { userId: v.id("users") },
	returns: v.union(v.object({ providerAccountId: v.string() }), v.null()),
	handler: async (ctx, args) => {
		const account = await ctx.db
			.query("authAccounts")
			.withIndex("userIdAndProvider", (q) =>
				q.eq("userId", args.userId).eq("provider", "password"),
			)
			.unique();
		return account ? { providerAccountId: account.providerAccountId } : null;
	},
});

export const changePassword = action({
	args: {
		currentPassword: v.string(),
		newPassword: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const userId = await getAuthUserId(ctx);
		const sessionId = await getAuthSessionId(ctx);
		if (!userId || !sessionId) throw new ConvexError("Not authenticated");
		try {
			validatePasswordRequirements(args.newPassword);
		} catch {
			throw new ConvexError("Use a password with at least 8 characters.");
		}
		if (args.currentPassword === args.newPassword) {
			throw new ConvexError("Choose a new password you have not just used.");
		}

		const account: { providerAccountId: string } | null = await ctx.runQuery(
			internal.auth.getPasswordAccountForChange,
			{ userId },
		);
		if (!account) throw new ConvexError("Password sign-in is not enabled.");

		let retrieved: Awaited<ReturnType<typeof retrieveAccount>>;
		try {
			retrieved = await retrieveAccount(ctx, {
				provider: "password",
				account: {
					id: account.providerAccountId,
					secret: args.currentPassword,
				},
			});
		} catch (error) {
			const message = error instanceof Error ? error.message : "";
			if (message.includes("TooManyFailedAttempts")) {
				throw new ConvexError("Too many attempts. Try again later.");
			}
			throw new ConvexError("Current password is incorrect.");
		}
		if (retrieved.user._id !== userId) {
			throw new ConvexError("Unauthorized");
		}

		await modifyAccountCredentials(ctx, {
			provider: "password",
			account: { id: account.providerAccountId, secret: args.newPassword },
		});
		await invalidateSessions(ctx, { userId, except: [sessionId] });
		await sendPasswordChangedNotice(ctx, account.providerAccountId);
		return null;
	},
});
