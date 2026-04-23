import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { parseResendInboundWebhookEvent } from "./lib/resend_inbound_payload";

const WEBHOOK_TOLERANCE_SECONDS = 5 * 60;

function parseWebhookSignatureHeaders(headers: Headers): {
	id: string;
	timestamp: string;
	signature: string;
} {
	return {
		id:
			headers.get("svix-id") ??
			headers.get("webhook-id") ??
			headers.get("x-svix-id") ??
			"",
		timestamp:
			headers.get("svix-timestamp") ??
			headers.get("webhook-timestamp") ??
			headers.get("x-svix-timestamp") ??
			"",
		signature:
			headers.get("svix-signature") ??
			headers.get("webhook-signature") ??
			headers.get("x-svix-signature") ??
			"",
	};
}

function extractSignatureCandidates(signatureHeader: string): string[] {
	return signatureHeader
		.split(/\s+/)
		.map((part) => part.trim())
		.filter(Boolean)
		.map((part) => part.replace(/^v1,/, ""));
}

function decodeBase64(base64: string): ArrayBuffer {
	const normalized = base64.replace(/-/g, "+").replace(/_/g, "/");
	const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
	const binary = atob(padded);
	const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
	return bytes.buffer.slice(
		bytes.byteOffset,
		bytes.byteOffset + bytes.byteLength,
	);
}

function encodeBase64(bytes: Uint8Array): string {
	return btoa(String.fromCharCode(...bytes));
}

async function verifyInboundWebhook(
	payload: string,
	headers: Headers,
): Promise<boolean> {
	const { id, timestamp, signature } = parseWebhookSignatureHeaders(headers);
	if (!id || !timestamp || !signature) return false;

	const timestampSeconds = Number(timestamp);
	if (
		!Number.isFinite(timestampSeconds) ||
		Math.abs(Date.now() / 1000 - timestampSeconds) > WEBHOOK_TOLERANCE_SECONDS
	) {
		return false;
	}

	const secret = process.env.RESEND_WEBHOOK_SECRET;
	if (!secret) return false;

	const signingSecret = secret.startsWith("whsec_")
		? secret.slice("whsec_".length)
		: secret;
	const cryptoKey = await crypto.subtle.importKey(
		"raw",
		decodeBase64(signingSecret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	const signed = await crypto.subtle.sign(
		"HMAC",
		cryptoKey,
		new TextEncoder().encode(`${id}.${timestamp}.${payload}`),
	);
	const expected = encodeBase64(new Uint8Array(signed));

	return extractSignatureCandidates(signature).some(
		(candidate) => candidate === expected,
	);
}

export const resendInboundWebhook = httpAction(async (ctx, request) => {
	const payload = await request.text();
	if (!(await verifyInboundWebhook(payload, request.headers))) {
		return new Response("invalid webhook signature", { status: 401 });
	}

	let event: unknown;
	try {
		event = JSON.parse(payload);
	} catch {
		return new Response("invalid webhook payload", { status: 400 });
	}

	const parsed = parseResendInboundWebhookEvent(event);
	if (parsed.kind === "ignoredEvent") {
		return new Response(null, { status: 204 });
	}
	if (parsed.kind === "invalidEmailReceivedEvent") {
		return new Response("invalid webhook payload", { status: 400 });
	}

	try {
		await ctx.runAction(internal.resend_actions.processInboundEmailEvent, {
			event: parsed.event,
		});
		return new Response(null, { status: 204 });
	} catch (error) {
		console.error("Resend inbound webhook failed", error);
		return new Response("failed to process inbound email", { status: 500 });
	}
});
