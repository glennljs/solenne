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

export function parseRevenueCatWebhook(payload: unknown): {
	eventId: string;
	type: string;
	appUserId?: string;
	periodType?: string;
	isTrialConversion?: boolean;
	productId?: string;
	store?: string;
	environment?: string;
	cancelReason?: string;
	expirationAt?: number;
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
	const expirationAtRaw = event.expiration_at_ms;
	const expirationAt =
		typeof expirationAtRaw === "number" && Number.isFinite(expirationAtRaw)
			? expirationAtRaw
			: undefined;
	return {
		eventId,
		type,
		appUserId,
		periodType: asString(event.period_type)?.toUpperCase(),
		isTrialConversion:
			typeof event.is_trial_conversion === "boolean"
				? event.is_trial_conversion
				: undefined,
		productId: asString(event.product_id),
		store: asString(event.store),
		environment: asString(event.environment)?.toUpperCase(),
		cancelReason,
		expirationAt,
	};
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
		const didFinalize = await ctx.runMutation(
			internal.billing.markWebhookEventProcessed,
			{
				eventId: parsed.eventId,
				processedAt: Date.now(),
			},
		);
		if (didFinalize) {
			await ctx.runAction(internal.owner_alerts.sendRevenueCatLifecycleAlert, {
				eventId: parsed.eventId,
				type: parsed.type,
				appUserId: parsed.appUserId,
				periodType: parsed.periodType,
				isTrialConversion: parsed.isTrialConversion,
				productId: parsed.productId,
				store: parsed.store,
				environment: parsed.environment,
				cancelReason: parsed.cancelReason,
				expirationAt: parsed.expirationAt,
			});
		}
		return new Response(null, { status: 200 });
	} catch (error) {
		console.error("RevenueCat webhook failed", error);
		return new Response("failed to process RevenueCat webhook", {
			status: 500,
		});
	}
});
