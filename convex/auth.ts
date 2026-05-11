import Google from "@auth/core/providers/google";
import { Email } from "@convex-dev/auth/providers/Email";
import { Password } from "@convex-dev/auth/providers/Password";
import {
	convexAuth,
	type EmailConfig,
	type GenericActionCtxWithAuthConfig,
} from "@convex-dev/auth/server";
import { Resend } from "@convex-dev/resend";
import { components } from "./_generated/api";
import type { DataModel, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { normalizeEmailAddress } from "./lib/email_addresses";
import { getNoreplyFromAddress } from "./lib/email_config";
import { buildGoogleAuthProfile } from "./lib/googleAuth";
import { syncHouseholdMemberProfilesForUser } from "./lib/householdMemberProfiles";
import { escapeHtml } from "./lib/html";

const isTestEnv =
	process.env.VITEST === "true" || process.env.NODE_ENV === "test";

const resend = new Resend(components.resend, {
	testMode: process.env.RESEND_API_KEY === undefined,
});

function validatePasswordRequirements(password: string) {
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
	const [{ identifier, url }, ctx] = args as [
		Parameters<EmailConfig<DataModel>["sendVerificationRequest"]>[0],
		GenericActionCtxWithAuthConfig<DataModel>,
	];
	if (isTestEnv) {
		return;
	}
	const safeUrl = escapeHtml(url);
	await resend.sendEmail(ctx, {
		from: getNoreplyFromAddress(),
		to: identifier,
		subject: "Verify your email for Solenne",
		html: `<p>Verify your email to continue with Solenne.</p><p><a href="${safeUrl}">Verify email</a></p><p>If the button does not work, paste this URL into your browser:</p><p>${safeUrl}</p>`,
		text: `Verify your email for Solenne.\n\nOpen this link: ${url}`,
	});
}) satisfies EmailConfig<DataModel>["sendVerificationRequest"];

const passwordVerificationEmail = Email({
	id: "password-verification",
	authorize: undefined,
	sendVerificationRequest: sendPasswordVerificationRequest,
});

const googleAuthClientId =
	process.env.AUTH_GOOGLE_CLIENT_ID ?? process.env.GOOGLE_CLIENT_ID;
const googleAuthClientSecret =
	process.env.AUTH_GOOGLE_CLIENT_SECRET ?? process.env.GOOGLE_CLIENT_SECRET;

const googleAuthProvider =
	googleAuthClientId && googleAuthClientSecret
		? Google({
				clientId: googleAuthClientId,
				clientSecret: googleAuthClientSecret,
				allowDangerousEmailAccountLinking: true,
				profile: buildGoogleAuthProfile,
			})
		: null;

const mobileAuthRedirectScheme =
	process.env.AUTH_MOBILE_REDIRECT_SCHEME ?? "solenne";

async function redirect({ redirectTo }: { redirectTo: string }) {
	const siteUrl = process.env.SITE_URL;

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
	providers: [
		...(googleAuthProvider ? [googleAuthProvider] : []),
		Password({
			profile: getPasswordProfile,
			validatePasswordRequirements,
			verify: passwordVerificationEmail,
		}),
	],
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
			if (userId !== null) {
				await ctx.db.patch(userId, userData);
			} else {
				userId = await ctx.db.insert("users", userData);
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
			return userId;
		},
	},
});
