"use node";

import { ConvexError } from "convex/values";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";
import { exchangeCodeForTokens, getProfile, startWatch } from "./client";
import { GOOGLE_OAUTH_BASE_URL, requireEnv, sha256Hex } from "./config";
import {
	createOauthStateToken,
	decryptRefreshToken,
	encryptRefreshToken,
} from "./crypto";
import {
	normalizeOauthRedirectPath,
	resolveOauthRedirectUrl,
} from "./oauth_redirect";

type BeginConnectArgs = {
	householdId: Id<"households">;
	redirectTo?: string;
};

type ConsumedOAuthState = {
	householdId: Id<"households">;
	userId: Id<"users">;
	redirectTo?: string;
};

type CompleteOAuthCallbackArgs = {
	code: string;
	state: string;
};

export async function beginConnectHandler(
	ctx: ActionCtx,
	args: BeginConnectArgs,
): Promise<{ authUrl: string }> {
	const siteUrl = requireEnv("SITE_URL");
	const redirectPath = normalizeOauthRedirectPath(args.redirectTo, siteUrl);
	if (args.redirectTo && !redirectPath) {
		throw new ConvexError("Invalid Gmail OAuth redirect target");
	}

	const membership = await ctx.runQuery(internal.gmail.getAuthorizedHousehold, {
		householdId: args.householdId,
	});
	const state = createOauthStateToken();
	const now = Date.now();
	await ctx.runMutation(internal.gmail_state.createOauthState, {
		stateHash: sha256Hex(state),
		householdId: args.householdId,
		userId: membership.userId,
		redirectTo: redirectPath,
		expiresAt: now + 15 * 60 * 1000,
		createdAt: now,
	});
	const authUrl = new URL(GOOGLE_OAUTH_BASE_URL);
	authUrl.searchParams.set("client_id", requireEnv("GOOGLE_CLIENT_ID"));
	authUrl.searchParams.set(
		"redirect_uri",
		requireEnv("GOOGLE_OAUTH_REDIRECT_URL"),
	);
	authUrl.searchParams.set("response_type", "code");
	authUrl.searchParams.set(
		"scope",
		"https://www.googleapis.com/auth/gmail.readonly",
	);
	authUrl.searchParams.set("access_type", "offline");
	authUrl.searchParams.set("include_granted_scopes", "true");
	authUrl.searchParams.set("prompt", "consent");
	authUrl.searchParams.set("state", state);
	return { authUrl: authUrl.toString() };
}

export async function completeOAuthCallbackHandler(
	ctx: ActionCtx,
	args: CompleteOAuthCallbackArgs,
): Promise<{ redirectUrl: string }> {
	const oauthState: ConsumedOAuthState | null = await ctx.runMutation(
		internal.gmail_state.consumeOauthState,
		{
			stateHash: sha256Hex(args.state),
			nowTs: Date.now(),
		},
	);
	if (!oauthState) {
		throw new ConvexError("Invalid or expired Gmail OAuth state");
	}

	const tokenResponse = await exchangeCodeForTokens(args.code);
	const profile = await getProfile(tokenResponse.access_token);
	const googleEmail = profile.emailAddress.trim().toLowerCase();
	const existingSource = await ctx.runQuery(
		internal.gmail.getGmailSourceByExternalAccountId,
		{
			externalAccountId: googleEmail,
		},
	);
	if (existingSource && existingSource.householdId !== oauthState.householdId) {
		throw new ConvexError(
			"This Gmail account is already connected to another household",
		);
	}

	const now = Date.now();
	const sourceId: Id<"sources"> = await ctx.runMutation(
		internal.gmail.upsertGmailSource,
		{
			householdId: oauthState.householdId,
			createdBy: oauthState.userId,
			connectionEmail: googleEmail,
			externalAccountId: googleEmail,
			ingestionMode: "inbox",
			ingestionLabelId: undefined,
			watchExpirationAt: undefined,
			status: "active",
			lastError: "",
			lastErrorAt: now,
			nowTs: now,
		},
	);

	const priorAccount = await ctx.runQuery(internal.gmail_state.getBySourceId, {
		sourceId,
	});
	const refreshToken =
		tokenResponse.refresh_token ??
		(priorAccount
			? await decryptRefreshToken(
					priorAccount.encryptedRefreshToken,
					priorAccount.refreshTokenIv,
				)
			: undefined);
	if (!refreshToken) {
		throw new ConvexError("Google did not return a refresh token");
	}
	const encrypted = await encryptRefreshToken(refreshToken);
	const watch = await startWatch(tokenResponse.access_token, "inbox");
	const watchExpirationAt = watch.expiration
		? Number(watch.expiration)
		: undefined;

	await ctx.runMutation(internal.gmail.patchSourceState, {
		sourceId,
		status: "active",
		watchExpirationAt,
		nowTs: now,
	});
	await ctx.runMutation(internal.gmail_state.upsertAccount, {
		sourceId,
		householdId: oauthState.householdId,
		connectedByUserId: oauthState.userId,
		googleEmail,
		encryptedRefreshToken: encrypted.ciphertext,
		refreshTokenIv: encrypted.iv,
		ingestionMode: "inbox",
		ingestionLabelId: undefined,
		historyId: watch.historyId ?? profile.historyId,
		watchExpirationAt,
		status: "active",
		lastError: "",
		lastErrorAt: now,
		initialBackfillCompletedAt: undefined,
		lastSuccessfulSyncAt: undefined,
		lastSyncAttemptAt: undefined,
		lastNotificationAt: undefined,
		nowTs: now,
	});
	await ctx.scheduler.runAfter(0, internal.gmail_actions.runInitialSync, {
		sourceId,
	});

	return {
		redirectUrl: resolveOauthRedirectUrl(
			oauthState.redirectTo,
			requireEnv("SITE_URL"),
		),
	};
}
