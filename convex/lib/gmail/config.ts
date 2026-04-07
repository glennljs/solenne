"use node";

import { createHash } from "node:crypto";
import { ConvexError } from "convex/values";
import type { Id } from "../../_generated/dataModel";

export const GOOGLE_OAUTH_BASE_URL =
	"https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GMAIL_API_BASE_URL =
	"https://gmail.googleapis.com/gmail/v1/users/me";
export const INITIAL_SYNC_MESSAGE_LIMIT = 500;
export const INITIAL_SYNC_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
export const WATCH_RENEWAL_WINDOW_MS = 48 * 60 * 60 * 1000;
export const STALE_SYNC_WINDOW_MS = 6 * 60 * 60 * 1000;

export function requireEnv(name: string): string {
	const value = process.env[name];
	if (!value) {
		throw new ConvexError(`Missing required environment variable: ${name}`);
	}
	return value;
}

export function asSourceId(sourceId: string): Id<"sources"> {
	return sourceId as Id<"sources">;
}

export function sha256Hex(value: string): string {
	return createHash("sha256").update(value).digest("hex");
}
