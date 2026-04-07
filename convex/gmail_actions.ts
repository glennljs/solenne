"use node";

import { createHash, randomBytes } from "node:crypto";
import { jwtVerify, createRemoteJWKSet } from "jose";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { action, internalAction, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";

const GOOGLE_OAUTH_BASE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GMAIL_API_BASE_URL = "https://gmail.googleapis.com/gmail/v1/users/me";
const GOOGLE_JWKS = createRemoteJWKSet(
	new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const INITIAL_SYNC_MESSAGE_LIMIT = 500;
const INITIAL_SYNC_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const WATCH_RENEWAL_WINDOW_MS = 48 * 60 * 60 * 1000;
const STALE_SYNC_WINDOW_MS = 6 * 60 * 60 * 1000;

type GoogleTokenResponse = {
	access_token: string;
	expires_in: number;
	refresh_token?: string;
	token_type: string;
	scope: string;
};

type GmailProfile = {
	emailAddress: string;
	historyId?: string;
};

type GmailListMessagesResponse = {
	messages?: Array<{ id: string }>;
	nextPageToken?: string;
};

type GmailHistoryResponse = {
	history?: Array<{
		id?: string;
		messagesAdded?: Array<{ message?: { id?: string } }>;
	}>;
	historyId?: string;
	nextPageToken?: string;
};

type GmailHeader = {
	name: string;
	value: string;
};

type GmailMessagePart = {
	mimeType?: string;
	filename?: string;
	headers?: GmailHeader[];
	body?: {
		attachmentId?: string;
		data?: string;
		size?: number;
	};
	parts?: GmailMessagePart[];
};

type GmailMessage = {
	id: string;
	threadId?: string;
	snippet?: string;
	internalDate?: string;
	payload?: GmailMessagePart;
};

type ParsedMessage = {
	subject?: string;
	fromName?: string;
	fromAddress?: string;
	replyToAddress?: string;
	toAddresses?: string[];
	ccAddresses?: string[];
	externalMessageId: string;
	externalThreadId?: string;
	snippet?: string;
	normalizedText?: string;
	normalizedHtml?: string;
	contentTruncated: boolean;
	hasAttachments: boolean;
	attachmentCount: number;
	sentAt?: number;
	sentAtOffsetMinutes?: number;
	receivedAt: number;
};

type ConsumedOAuthState = {
	householdId: Id<"households">;
	userId: Id<"users">;
	redirectTo?: string;
};

class HistoryExpiredError extends Error {}

function requireEnv(name: string): string {
	const value = process.env[name];
	if (!value)
		throw new ConvexError(`Missing required environment variable: ${name}`);
	return value;
}

function asSourceId(sourceId: string): Id<"sources"> {
	return sourceId as Id<"sources">;
}

function sha256Hex(value: string): string {
	return createHash("sha256").update(value).digest("hex");
}

async function encryptRefreshToken(plaintext: string): Promise<{
	ciphertext: string;
	iv: string;
}> {
	const rawKey = Buffer.from(
		requireEnv("GOOGLE_TOKEN_ENCRYPTION_KEY"),
		"base64",
	);
	if (rawKey.byteLength !== 32) {
		throw new ConvexError(
			"GOOGLE_TOKEN_ENCRYPTION_KEY must decode to 32 bytes",
		);
	}
	const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, [
		"encrypt",
	]);
	const iv = randomBytes(12);
	const encrypted = await crypto.subtle.encrypt(
		{ name: "AES-GCM", iv },
		key,
		new TextEncoder().encode(plaintext),
	);
	return {
		ciphertext: Buffer.from(encrypted).toString("base64"),
		iv: iv.toString("base64"),
	};
}

async function decryptRefreshToken(
	ciphertext: string,
	iv: string,
): Promise<string> {
	const rawKey = Buffer.from(
		requireEnv("GOOGLE_TOKEN_ENCRYPTION_KEY"),
		"base64",
	);
	if (rawKey.byteLength !== 32) {
		throw new ConvexError(
			"GOOGLE_TOKEN_ENCRYPTION_KEY must decode to 32 bytes",
		);
	}
	const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, [
		"decrypt",
	]);
	const decrypted = await crypto.subtle.decrypt(
		{ name: "AES-GCM", iv: Buffer.from(iv, "base64") },
		key,
		Buffer.from(ciphertext, "base64"),
	);
	return new TextDecoder().decode(decrypted);
}

async function fetchJson<T>(input: string, init: RequestInit): Promise<T> {
	const response = await fetch(input, init);
	if (!response.ok) {
		let details = "";
		try {
			const body = await response.json();
			details =
				body.error_description ?? body.error?.message ?? JSON.stringify(body);
			if (response.status === 404 && body.error?.status === "NOT_FOUND") {
				throw new HistoryExpiredError(details || "history cursor expired");
			}
			if (response.status === 404 && body.error?.code === 404) {
				throw new HistoryExpiredError(details || "history cursor expired");
			}
		} catch (error) {
			if (error instanceof HistoryExpiredError) throw error;
			details = await response.text();
		}
		throw new Error(`Request failed (${response.status}): ${details}`);
	}
	return (await response.json()) as T;
}

async function exchangeCodeForTokens(
	code: string,
): Promise<GoogleTokenResponse> {
	return await fetchJson<GoogleTokenResponse>(GOOGLE_TOKEN_URL, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams({
			client_id: requireEnv("GOOGLE_CLIENT_ID"),
			client_secret: requireEnv("GOOGLE_CLIENT_SECRET"),
			redirect_uri: requireEnv("GOOGLE_OAUTH_REDIRECT_URL"),
			grant_type: "authorization_code",
			code,
		}),
	});
}

async function refreshAccessToken(refreshToken: string): Promise<string> {
	const result = await fetchJson<GoogleTokenResponse>(GOOGLE_TOKEN_URL, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams({
			client_id: requireEnv("GOOGLE_CLIENT_ID"),
			client_secret: requireEnv("GOOGLE_CLIENT_SECRET"),
			refresh_token: refreshToken,
			grant_type: "refresh_token",
		}),
	});
	return result.access_token;
}

async function getProfile(accessToken: string): Promise<GmailProfile> {
	return await fetchJson<GmailProfile>(`${GMAIL_API_BASE_URL}/profile`, {
		method: "GET",
		headers: { Authorization: `Bearer ${accessToken}` },
	});
}

async function startWatch(
	accessToken: string,
	ingestionMode: "inbox" | "label" | "mailbox",
	ingestionLabelId?: string,
): Promise<{ historyId?: string; expiration?: string }> {
	const body: Record<string, unknown> = {
		topicName: requireEnv("GOOGLE_PUBSUB_TOPIC"),
	};
	if (ingestionMode === "inbox") {
		body.labelIds = ["INBOX"];
		body.labelFilterBehavior = "INCLUDE";
	}
	if (ingestionMode === "label" && ingestionLabelId) {
		body.labelIds = [ingestionLabelId];
		body.labelFilterBehavior = "INCLUDE";
	}
	return await fetchJson<{ historyId?: string; expiration?: string }>(
		`${GMAIL_API_BASE_URL}/watch`,
		{
			method: "POST",
			headers: {
				Authorization: `Bearer ${accessToken}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify(body),
		},
	);
}

async function stopWatch(accessToken: string): Promise<void> {
	await fetchJson<Record<string, never>>(`${GMAIL_API_BASE_URL}/stop`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${accessToken}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({}),
	});
}

async function listInitialMessageIds(
	accessToken: string,
	ingestionMode: "inbox" | "label" | "mailbox",
	ingestionLabelId?: string,
): Promise<string[]> {
	const ids: string[] = [];
	let pageToken: string | undefined;
	while (ids.length < INITIAL_SYNC_MESSAGE_LIMIT) {
		const url = new URL(`${GMAIL_API_BASE_URL}/messages`);
		url.searchParams.set("maxResults", "100");
		url.searchParams.set("includeSpamTrash", "false");
		if (pageToken) url.searchParams.set("pageToken", pageToken);
		if (ingestionMode === "inbox") {
			url.searchParams.append("labelIds", "INBOX");
		}
		if (ingestionMode === "label" && ingestionLabelId) {
			url.searchParams.append("labelIds", ingestionLabelId);
		}
		const result = await fetchJson<GmailListMessagesResponse>(url.toString(), {
			method: "GET",
			headers: { Authorization: `Bearer ${accessToken}` },
		});
		for (const message of result.messages ?? []) {
			ids.push(message.id);
			if (ids.length >= INITIAL_SYNC_MESSAGE_LIMIT) break;
		}
		if (!result.nextPageToken) break;
		pageToken = result.nextPageToken;
	}
	return ids;
}

async function listHistoryMessageIds(
	accessToken: string,
	startHistoryId: string,
	ingestionMode: "inbox" | "label" | "mailbox",
	ingestionLabelId?: string,
): Promise<{ ids: string[]; historyId?: string }> {
	const ids = new Set<string>();
	let pageToken: string | undefined;
	let latestHistoryId: string | undefined;
	while (true) {
		const url = new URL(`${GMAIL_API_BASE_URL}/history`);
		url.searchParams.set("startHistoryId", startHistoryId);
		url.searchParams.append("historyTypes", "messageAdded");
		url.searchParams.set("maxResults", "100");
		if (pageToken) url.searchParams.set("pageToken", pageToken);
		if (ingestionMode === "inbox") {
			url.searchParams.set("labelId", "INBOX");
		}
		if (ingestionMode === "label" && ingestionLabelId) {
			url.searchParams.set("labelId", ingestionLabelId);
		}
		const result = await fetchJson<GmailHistoryResponse>(url.toString(), {
			method: "GET",
			headers: { Authorization: `Bearer ${accessToken}` },
		});
		latestHistoryId = result.historyId ?? latestHistoryId;
		for (const entry of result.history ?? []) {
			for (const message of entry.messagesAdded ?? []) {
				if (message.message?.id) ids.add(message.message.id);
			}
		}
		if (!result.nextPageToken) break;
		pageToken = result.nextPageToken;
	}
	return { ids: [...ids], historyId: latestHistoryId };
}

async function getMessage(
	accessToken: string,
	messageId: string,
): Promise<GmailMessage> {
	return await fetchJson<GmailMessage>(
		`${GMAIL_API_BASE_URL}/messages/${messageId}?format=full`,
		{
			method: "GET",
			headers: { Authorization: `Bearer ${accessToken}` },
		},
	);
}

function decodeBase64Url(value: string): string {
	const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
	const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
	return Buffer.from(padded, "base64").toString("utf8");
}

function collectBody(
	part: GmailMessagePart | undefined,
	bucket: { text: string[]; html: string[]; attachmentCount: number },
): void {
	if (!part) return;
	const mimeType = part.mimeType?.toLowerCase();
	if (mimeType === "text/plain" && part.body?.data) {
		bucket.text.push(decodeBase64Url(part.body.data));
	}
	if (mimeType === "text/html" && part.body?.data) {
		bucket.html.push(decodeBase64Url(part.body.data));
	}
	if (
		(part.filename && part.filename.trim() !== "") ||
		part.body?.attachmentId
	) {
		bucket.attachmentCount += 1;
	}
	for (const child of part.parts ?? []) {
		collectBody(child, bucket);
	}
}

function findHeader(
	headers: GmailHeader[] | undefined,
	name: string,
): string | undefined {
	return headers?.find(
		(header) => header.name.toLowerCase() === name.toLowerCase(),
	)?.value;
}

function splitAddresses(value: string | undefined): string[] | undefined {
	if (!value) return undefined;
	const addresses = value
		.split(",")
		.map((part) => part.trim())
		.filter(Boolean);
	return addresses.length > 0 ? addresses : undefined;
}

function parseMailbox(value: string | undefined): {
	name?: string;
	address?: string;
} {
	if (!value) return {};
	const match = value.match(/^(.*)<([^>]+)>$/);
	if (match) {
		return {
			name: match[1].trim().replaceAll('"', "") || undefined,
			address: match[2].trim().toLowerCase(),
		};
	}
	return { address: value.trim().toLowerCase() };
}

function parseOffsetMinutes(value: string | undefined): number | undefined {
	if (!value) return undefined;
	if (/\b(?:UTC|GMT|Z)\b/i.test(value)) return 0;
	const match = value.match(/([+-])(\d{2}):?(\d{2})\b/);
	if (!match) return undefined;
	const sign = match[1] === "-" ? -1 : 1;
	return sign * (Number(match[2]) * 60 + Number(match[3]));
}

function parseMessage(message: GmailMessage): ParsedMessage {
	const bucket = {
		text: [] as string[],
		html: [] as string[],
		attachmentCount: 0,
	};
	collectBody(message.payload, bucket);
	const headers = message.payload?.headers ?? [];
	const from = parseMailbox(findHeader(headers, "From"));
	const plainText = bucket.text.join("\n\n").trim();
	const htmlText = bucket.html.join("\n\n").trim();
	const normalizedText =
		plainText.length > 0 ? plainText.slice(0, 100_000) : undefined;
	const normalizedHtml =
		htmlText.length > 0 ? htmlText.slice(0, 100_000) : undefined;
	const dateHeader = findHeader(headers, "Date");
	const sentAt = dateHeader ? Date.parse(dateHeader) : NaN;
	const receivedAt = message.internalDate
		? Number(message.internalDate)
		: Date.now();
	return {
		subject: findHeader(headers, "Subject"),
		fromName: from.name,
		fromAddress: from.address,
		replyToAddress: parseMailbox(findHeader(headers, "Reply-To")).address,
		toAddresses: splitAddresses(findHeader(headers, "To")),
		ccAddresses: splitAddresses(findHeader(headers, "Cc")),
		externalMessageId: message.id,
		externalThreadId: message.threadId,
		snippet: message.snippet,
		normalizedText,
		normalizedHtml,
		contentTruncated:
			plainText.length > (normalizedText?.length ?? 0) ||
			htmlText.length > (normalizedHtml?.length ?? 0),
		hasAttachments: bucket.attachmentCount > 0,
		attachmentCount: bucket.attachmentCount,
		sentAt: Number.isFinite(sentAt) ? sentAt : undefined,
		sentAtOffsetMinutes: parseOffsetMinutes(dateHeader),
		receivedAt,
	};
}

function isInvalidGrant(error: unknown): boolean {
	return error instanceof Error && error.message.includes("invalid_grant");
}

async function recordSyncSuccess(
	ctx: ActionCtx,
	sourceId: Id<"sources">,
	runId: string,
	historyId: string | undefined,
	markInitialBackfill: boolean,
): Promise<void> {
	const now = Date.now();
	await ctx.runMutation(internal.gmail_state.patchAccount, {
		sourceId,
		status: "active",
		historyId,
		lastSuccessfulSyncAt: now,
		initialBackfillCompletedAt: markInitialBackfill ? now : undefined,
		lastError: "",
		lastErrorAt: now,
		nowTs: now,
	});
	await ctx.runMutation(internal.gmail.patchSourceState, {
		sourceId,
		status: "active",
		lastSyncedAt: now,
		lastError: "",
		lastErrorAt: now,
		nowTs: now,
	});
	await ctx.runMutation(internal.gmail_state.finishSyncRun, {
		runId: runId as never,
		status: "completed",
		finishedAt: now,
	});
}

async function recordSyncFailure(
	ctx: ActionCtx,
	sourceId: Id<"sources">,
	runId: string,
	error: unknown,
): Promise<void> {
	const now = Date.now();
	const message = error instanceof Error ? error.message : String(error);
	const status = isInvalidGrant(error) ? "reauthRequired" : "error";
	await ctx.runMutation(internal.gmail_state.patchAccount, {
		sourceId,
		status,
		lastError: message,
		lastErrorAt: now,
		nowTs: now,
	});
	await ctx.runMutation(internal.gmail.patchSourceState, {
		sourceId,
		status: "error",
		lastError: message,
		lastErrorAt: now,
		nowTs: now,
	});
	await ctx.runMutation(internal.gmail_state.finishSyncRun, {
		runId: runId as never,
		status: "failed",
		finishedAt: now,
		errorMessage: message,
	});
}

async function runSync(
	ctx: ActionCtx,
	sourceId: Id<"sources">,
	runType: "initialSync" | "historySync" | "recovery",
	trigger: string,
): Promise<void> {
	const source = await ctx.runQuery(internal.gmail.getSourceById, { sourceId });
	if (!source || source.kind !== "gmail") {
		throw new ConvexError("Gmail source not found");
	}
	const account = await ctx.runQuery(internal.gmail_state.getBySourceId, {
		sourceId,
	});
	if (!account) {
		throw new ConvexError("Gmail account state not found");
	}
	const now = Date.now();
	const runId = await ctx.runMutation(internal.gmail_state.startSyncRun, {
		sourceId,
		runType,
		trigger,
		startedAt: now,
	});
	await ctx.runMutation(internal.gmail_state.patchAccount, {
		sourceId,
		lastSyncAttemptAt: now,
		nowTs: now,
	});

	try {
		const refreshToken = await decryptRefreshToken(
			account.encryptedRefreshToken,
			account.refreshTokenIv,
		);
		const accessToken = await refreshAccessToken(refreshToken);
		let historyId = account.historyId;
		let messageIds: string[] = [];
		if (runType === "initialSync" || !account.historyId) {
			messageIds = await listInitialMessageIds(
				accessToken,
				account.ingestionMode,
				account.ingestionLabelId,
			);
		} else {
			const delta = await listHistoryMessageIds(
				accessToken,
				account.historyId,
				account.ingestionMode,
				account.ingestionLabelId,
			);
			messageIds = delta.ids;
			historyId = delta.historyId ?? historyId;
		}

		const cutoff = Date.now() - INITIAL_SYNC_WINDOW_MS;
		for (const externalMessageId of messageIds) {
			const fullMessage = await getMessage(accessToken, externalMessageId);
			const parsed = parseMessage(fullMessage);
			if (runType === "initialSync" && parsed.receivedAt < cutoff) {
				continue;
			}
			const messageId: Id<"messages"> = await ctx.runMutation(
				internal.gmail.upsertMessage,
				{
					householdId: source.householdId,
					sourceId,
					subject: parsed.subject,
					fromName: parsed.fromName,
					fromAddress: parsed.fromAddress,
					replyToAddress: parsed.replyToAddress,
					toAddresses: parsed.toAddresses,
					ccAddresses: parsed.ccAddresses,
					externalMessageId: parsed.externalMessageId,
					externalThreadId: parsed.externalThreadId,
					snippet: parsed.snippet,
					normalizedText: parsed.normalizedText,
					normalizedHtml: parsed.normalizedHtml,
					contentTruncated: parsed.contentTruncated,
					hasAttachments: parsed.hasAttachments,
					attachmentCount: parsed.attachmentCount,
					sentAt: parsed.sentAt,
					sentAtOffsetMinutes: parsed.sentAtOffsetMinutes,
					receivedAt: parsed.receivedAt,
					processedAt: undefined,
				},
			);
			await ctx.runMutation(internal.ingestion.onMessageIngested, {
				messageId,
			});
		}

		await recordSyncSuccess(
			ctx,
			sourceId,
			runId as string,
			historyId,
			runType === "initialSync",
		);
	} catch (error) {
		if (error instanceof HistoryExpiredError && runType !== "initialSync") {
			await recordSyncFailure(ctx, sourceId, runId as string, error);
			await runSync(ctx, sourceId, "initialSync", `${trigger}:historyExpired`);
			return;
		}
		await recordSyncFailure(ctx, sourceId, runId as string, error);
		throw error;
	}
}

async function verifyPubSubJwt(
	authorizationHeader: string | undefined,
): Promise<void> {
	if (!authorizationHeader?.startsWith("Bearer ")) {
		throw new ConvexError("Missing Pub/Sub bearer token");
	}
	const token = authorizationHeader.slice("Bearer ".length);
	await jwtVerify(token, GOOGLE_JWKS, {
		audience: requireEnv("GOOGLE_PUBSUB_AUDIENCE"),
		issuer: ["https://accounts.google.com", "accounts.google.com"],
	});
}

export const beginConnect = action({
	args: {
		householdId: v.id("households"),
		redirectTo: v.optional(v.string()),
	},
	returns: v.object({ authUrl: v.string() }),
	handler: async (ctx, args) => {
		const membership = await ctx.runQuery(
			internal.gmail.getAuthorizedHousehold,
			{
				householdId: args.householdId,
			},
		);
		const state = randomBytes(32).toString("hex");
		const now = Date.now();
		await ctx.runMutation(internal.gmail_state.createOauthState, {
			stateHash: sha256Hex(state),
			householdId: args.householdId,
			userId: membership.userId,
			redirectTo: args.redirectTo,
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
	},
});

export const completeOAuthCallback: ReturnType<typeof internalAction> =
	internalAction({
		args: { code: v.string(), state: v.string() },
		returns: v.object({ redirectUrl: v.string() }),
		handler: async (
			ctx,
			args,
		): Promise<{
			redirectUrl: string;
		}> => {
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
			if (
				existingSource &&
				existingSource.householdId !== oauthState.householdId
			) {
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

			const priorAccount = await ctx.runQuery(
				internal.gmail_state.getBySourceId,
				{
					sourceId,
				},
			);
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
				redirectUrl:
					oauthState.redirectTo ??
					`${requireEnv("SITE_URL")}/dashboard?gmail=connected`,
			};
		},
	});

export const runInitialSync = internalAction({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: async (ctx, args) => {
		await runSync(ctx, args.sourceId, "initialSync", "oauthCallback");
		return null;
	},
});

export const processHistoryDelta = internalAction({
	args: { sourceId: v.id("sources"), trigger: v.string() },
	returns: v.null(),
	handler: async (ctx, args) => {
		await runSync(ctx, args.sourceId, "historySync", args.trigger);
		return null;
	},
});

export const renewSourceWatch = internalAction({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: async (ctx, args) => {
		const source = await ctx.runQuery(internal.gmail.getSourceById, {
			sourceId: args.sourceId,
		});
		if (!source || source.kind !== "gmail") return null;
		const account = await ctx.runQuery(internal.gmail_state.getBySourceId, {
			sourceId: args.sourceId,
		});
		if (!account || account.status !== "active") return null;
		const runId = await ctx.runMutation(internal.gmail_state.startSyncRun, {
			sourceId: args.sourceId,
			runType: "watchRenewal",
			trigger: "cron",
			startedAt: Date.now(),
		});
		try {
			const refreshToken = await decryptRefreshToken(
				account.encryptedRefreshToken,
				account.refreshTokenIv,
			);
			const accessToken = await refreshAccessToken(refreshToken);
			const watch = await startWatch(
				accessToken,
				account.ingestionMode,
				account.ingestionLabelId,
			);
			const now = Date.now();
			const watchExpirationAt = watch.expiration
				? Number(watch.expiration)
				: undefined;
			await ctx.runMutation(internal.gmail_state.patchAccount, {
				sourceId: args.sourceId,
				historyId: watch.historyId ?? account.historyId,
				watchExpirationAt,
				status: "active",
				nowTs: now,
			});
			await ctx.runMutation(internal.gmail.patchSourceState, {
				sourceId: args.sourceId,
				status: "active",
				watchExpirationAt,
				nowTs: now,
			});
			await ctx.runMutation(internal.gmail_state.finishSyncRun, {
				runId: runId as never,
				status: "completed",
				finishedAt: now,
			});
		} catch (error) {
			await recordSyncFailure(ctx, args.sourceId, runId as string, error);
		}
		return null;
	},
});

export const renewExpiringWatches = internalAction({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const accounts = await ctx.runQuery(
			internal.gmail_state.listExpiringAccounts,
			{
				beforeTs: Date.now() + WATCH_RENEWAL_WINDOW_MS,
				limit: 50,
			},
		);
		for (const account of accounts) {
			await ctx.scheduler.runAfter(0, internal.gmail_actions.renewSourceWatch, {
				sourceId: asSourceId(account.sourceId),
			});
		}
		return null;
	},
});

export const recoverStaleSources = internalAction({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const accounts = await ctx.runQuery(
			internal.gmail_state.listAccountsByStatus,
			{
				status: "active",
				limit: 100,
			},
		);
		const cutoff = Date.now() - STALE_SYNC_WINDOW_MS;
		for (const account of accounts) {
			const staleAt = account.lastSuccessfulSyncAt ?? 0;
			if (staleAt > cutoff) continue;
			await ctx.scheduler.runAfter(
				0,
				internal.gmail_actions.processHistoryDelta,
				{
					sourceId: asSourceId(account.sourceId),
					trigger: "staleRecovery",
				},
			);
		}
		return null;
	},
});

export const handlePubSubPush = internalAction({
	args: {
		authorizationHeader: v.optional(v.string()),
		body: v.string(),
	},
	returns: v.object({ accepted: v.boolean(), duplicate: v.boolean() }),
	handler: async (ctx, args) => {
		await verifyPubSubJwt(args.authorizationHeader);
		const envelope = JSON.parse(args.body) as {
			message?: {
				data?: string;
				messageId?: string;
			};
		};
		const deliveryId = envelope.message?.messageId;
		const data = envelope.message?.data;
		if (!deliveryId || !data) {
			throw new ConvexError("Invalid Pub/Sub payload");
		}
		const payload = JSON.parse(
			Buffer.from(data, "base64").toString("utf8"),
		) as {
			emailAddress?: string;
			historyId?: string;
		};
		if (!payload.emailAddress || !payload.historyId) {
			throw new ConvexError("Invalid Gmail push payload");
		}
		const account = await ctx.runQuery(internal.gmail_state.getByGoogleEmail, {
			googleEmail: payload.emailAddress.trim().toLowerCase(),
		});
		if (!account) {
			return { accepted: true, duplicate: false };
		}
		const accepted = await ctx.runMutation(
			internal.gmail_state.recordNotificationReceipt,
			{
				deliveryId,
				sourceId: account.sourceId,
				historyId: payload.historyId,
				receivedAt: Date.now(),
			},
		);
		if (!accepted) {
			return { accepted: true, duplicate: true };
		}
		await ctx.runMutation(internal.gmail_state.patchAccount, {
			sourceId: account.sourceId,
			lastNotificationAt: Date.now(),
			nowTs: Date.now(),
		});
		await ctx.scheduler.runAfter(
			0,
			internal.gmail_actions.processHistoryDelta,
			{
				sourceId: asSourceId(account.sourceId),
				trigger: "pubsub",
			},
		);
		return { accepted: true, duplicate: false };
	},
});

export const pauseSource = action({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: async (ctx, args) => {
		const source = await ctx.runQuery(internal.gmail.getAuthorizedSource, {
			sourceId: args.sourceId,
		});
		if (source.kind !== "gmail") {
			throw new ConvexError("Source is not a Gmail source");
		}
		const account = await ctx.runQuery(internal.gmail_state.getBySourceId, {
			sourceId: args.sourceId,
		});
		if (account) {
			const refreshToken = await decryptRefreshToken(
				account.encryptedRefreshToken,
				account.refreshTokenIv,
			);
			try {
				const accessToken = await refreshAccessToken(refreshToken);
				await stopWatch(accessToken);
			} catch {
				// Best-effort stop; local pause still applies.
			}
			await ctx.runMutation(internal.gmail_state.patchAccount, {
				sourceId: args.sourceId,
				status: "paused",
				nowTs: Date.now(),
			});
		}
		await ctx.runMutation(internal.gmail.patchSourceState, {
			sourceId: args.sourceId,
			status: "paused",
			nowTs: Date.now(),
		});
		return null;
	},
});

export const resumeSource = action({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: async (ctx, args) => {
		const source = await ctx.runQuery(internal.gmail.getAuthorizedSource, {
			sourceId: args.sourceId,
		});
		if (source.kind !== "gmail") {
			throw new ConvexError("Source is not a Gmail source");
		}
		const account = await ctx.runQuery(internal.gmail_state.getBySourceId, {
			sourceId: args.sourceId,
		});
		if (!account) {
			throw new ConvexError("Gmail account state not found");
		}
		const refreshToken = await decryptRefreshToken(
			account.encryptedRefreshToken,
			account.refreshTokenIv,
		);
		const accessToken = await refreshAccessToken(refreshToken);
		const watch = await startWatch(
			accessToken,
			account.ingestionMode,
			account.ingestionLabelId,
		);
		const watchExpirationAt = watch.expiration
			? Number(watch.expiration)
			: undefined;
		const now = Date.now();
		await ctx.runMutation(internal.gmail_state.patchAccount, {
			sourceId: args.sourceId,
			status: "active",
			historyId: watch.historyId ?? account.historyId,
			watchExpirationAt,
			nowTs: now,
		});
		await ctx.runMutation(internal.gmail.patchSourceState, {
			sourceId: args.sourceId,
			status: "active",
			watchExpirationAt,
			nowTs: now,
		});
		await ctx.scheduler.runAfter(
			0,
			internal.gmail_actions.processHistoryDelta,
			{
				sourceId: args.sourceId,
				trigger: "manualResume",
			},
		);
		return null;
	},
});

export const disconnectSource = action({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: async (ctx, args) => {
		const source = await ctx.runQuery(internal.gmail.getAuthorizedSource, {
			sourceId: args.sourceId,
		});
		if (source.kind !== "gmail") {
			throw new ConvexError("Source is not a Gmail source");
		}
		const account = await ctx.runQuery(internal.gmail_state.getBySourceId, {
			sourceId: args.sourceId,
		});
		if (account) {
			const runId = await ctx.runMutation(internal.gmail_state.startSyncRun, {
				sourceId: args.sourceId,
				runType: "disconnect",
				trigger: "manual",
				startedAt: Date.now(),
			});
			try {
				const refreshToken = await decryptRefreshToken(
					account.encryptedRefreshToken,
					account.refreshTokenIv,
				);
				const accessToken = await refreshAccessToken(refreshToken);
				await stopWatch(accessToken);
			} catch {
				// Best-effort disconnect.
			}
			await ctx.runMutation(internal.gmail_state.removeAccount, {
				sourceId: args.sourceId,
			});
			await ctx.runMutation(internal.gmail_state.finishSyncRun, {
				runId: runId as never,
				status: "completed",
				finishedAt: Date.now(),
			});
		}
		await ctx.runMutation(internal.gmail.patchSourceState, {
			sourceId: args.sourceId,
			status: "paused",
			nowTs: Date.now(),
		});
		return null;
	},
});
