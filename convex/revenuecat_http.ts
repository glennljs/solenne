import { internal } from "./_generated/api";
import { env, httpAction } from "./_generated/server";

function cleanOptionalString(value: string | undefined): string | undefined {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
	return value !== null && typeof value === "object"
		? (value as Record<string, unknown>)
		: null;
}

function asString(value: unknown): string | undefined {
	return typeof value === "string" && value.trim().length > 0
		? value.trim()
		: undefined;
}

function firstString(value: unknown): string | undefined {
	return Array.isArray(value)
		? value.find((entry): entry is string => typeof entry === "string")
		: undefined;
}

function parseRevenueCatWebhook(payload: unknown): {
	eventId: string;
	type: string;
	appUserId?: string;
	cancelReason?: string;
} | null {
	const root = asRecord(payload);
	const event = asRecord(root?.event);
	if (!event) return null;
	const eventId = asString(event.id);
	const type = asString(event.type);
	if (!eventId || !type) return null;

	const appUserId =
		asString(event.app_user_id) ??
		firstString(event.transferred_to) ??
		asString(event.original_app_user_id);
	const cancelReason = asString(event.cancel_reason);
	return { eventId, type, appUserId, cancelReason };
}

function isAuthorized(headers: Headers): boolean {
	const expected = cleanOptionalString(env.REVENUECAT_WEBHOOK_SECRET);
	if (!expected) return false;
	return headers.get("authorization") === expected;
}

export const revenueCatWebhook = httpAction(async (ctx, request) => {
	if (!isAuthorized(request.headers)) {
		return new Response("invalid webhook authorization", { status: 401 });
	}

	let payload: unknown;
	try {
		payload = await request.json();
	} catch {
		return new Response("invalid webhook payload", { status: 400 });
	}

	const parsed = parseRevenueCatWebhook(payload);
	if (!parsed) {
		return new Response("invalid webhook payload", { status: 400 });
	}
	if (!parsed.appUserId) {
		// Nothing actionable without an app user id (e.g. some test/transfer
		// events). Ack so RevenueCat does not retry indefinitely.
		return new Response(null, { status: 200 });
	}

	const receivedAt = Date.now();
	const receipt = await ctx.runMutation(
		internal.billing.recordWebhookEventReceipt,
		{
			eventId: parsed.eventId,
			type: parsed.type,
			appUserId: parsed.appUserId,
			cancelReason: parsed.cancelReason,
			receivedAt,
		},
	);
	if (receipt.duplicate && receipt.processed) {
		return new Response(null, { status: 200 });
	}

	try {
		await ctx.runAction(internal.billing.syncByAppUserId, {
			appUserId: parsed.appUserId,
		});
		await ctx.runMutation(internal.billing.markWebhookEventProcessed, {
			eventId: parsed.eventId,
			processedAt: Date.now(),
		});
		return new Response(null, { status: 200 });
	} catch (error) {
		console.error("RevenueCat webhook failed", error);
		return new Response("failed to process RevenueCat webhook", {
			status: 500,
		});
	}
});
