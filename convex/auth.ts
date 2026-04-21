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
import type { DataModel } from "./_generated/dataModel";
import { normalizeEmailAddress } from "./lib/email_addresses";
import { buildGoogleAuthProfile } from "./lib/googleAuth";
import { syncHouseholdMemberProfilesForUser } from "./lib/householdMemberProfiles";
import { escapeHtml } from "./lib/html";

const DEFAULT_AUTH_EMAIL_FROM = "Solenne <noreply@solenne.life>";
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
		from:
			process.env.AUTH_EMAIL_FROM ??
			process.env.INVITE_EMAIL_FROM ??
			DEFAULT_AUTH_EMAIL_FROM,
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
		afterUserCreatedOrUpdated: async (ctx, args) => {
			const now = Date.now();
			const user = await ctx.db.get(args.userId);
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
			await ctx.db.patch(args.userId, patch);
			await syncHouseholdMemberProfilesForUser(ctx, args.userId);
		},
	},
});
