"use node";

import { randomBytes } from "node:crypto";
import { ConvexError } from "convex/values";
import { requireEnv } from "./config";

function requireEncryptionKey(): Buffer {
	const rawKey = Buffer.from(
		requireEnv("GOOGLE_TOKEN_ENCRYPTION_KEY"),
		"base64",
	);
	if (rawKey.byteLength !== 32) {
		throw new ConvexError(
			"GOOGLE_TOKEN_ENCRYPTION_KEY must decode to 32 bytes",
		);
	}
	return rawKey;
}

function toBytes(value: Buffer): Uint8Array<ArrayBuffer> {
	return Uint8Array.from(value);
}

export function createOauthStateToken(): string {
	return randomBytes(32).toString("hex");
}

export async function encryptRefreshToken(plaintext: string): Promise<{
	ciphertext: string;
	iv: string;
}> {
	const key = await crypto.subtle.importKey(
		"raw",
		toBytes(requireEncryptionKey()),
		"AES-GCM",
		false,
		["encrypt"],
	);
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

export async function decryptRefreshToken(
	ciphertext: string,
	iv: string,
): Promise<string> {
	const key = await crypto.subtle.importKey(
		"raw",
		toBytes(requireEncryptionKey()),
		"AES-GCM",
		false,
		["decrypt"],
	);
	const decrypted = await crypto.subtle.decrypt(
		{ name: "AES-GCM", iv: toBytes(Buffer.from(iv, "base64")) },
		key,
		toBytes(Buffer.from(ciphertext, "base64")),
	);
	return new TextDecoder().decode(decrypted);
}
