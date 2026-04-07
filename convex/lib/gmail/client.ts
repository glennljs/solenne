"use node";

import { ConvexError } from "convex/values";
import { createRemoteJWKSet, jwtVerify } from "jose";
import {
	GMAIL_API_BASE_URL,
	GOOGLE_TOKEN_URL,
	INITIAL_SYNC_MESSAGE_LIMIT,
	requireEnv,
} from "./config";
import type {
	GmailHistoryResponse,
	GmailListMessagesResponse,
	GmailMessage,
	GmailProfile,
	GoogleTokenResponse,
} from "./types";

const GOOGLE_JWKS = createRemoteJWKSet(
	new URL("https://www.googleapis.com/oauth2/v3/certs"),
);

export class HistoryExpiredError extends Error {}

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

export async function exchangeCodeForTokens(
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

export async function refreshAccessToken(
	refreshToken: string,
): Promise<string> {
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

export async function getProfile(accessToken: string): Promise<GmailProfile> {
	return await fetchJson<GmailProfile>(`${GMAIL_API_BASE_URL}/profile`, {
		method: "GET",
		headers: { Authorization: `Bearer ${accessToken}` },
	});
}

export async function startWatch(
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

export async function stopWatch(accessToken: string): Promise<void> {
	await fetchJson<Record<string, never>>(`${GMAIL_API_BASE_URL}/stop`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${accessToken}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({}),
	});
}

export async function listInitialMessageIds(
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

export async function listHistoryMessageIds(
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

export async function getMessage(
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

export async function verifyPubSubJwt(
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
