import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { env, internalAction } from "./_generated/server";

const TELEGRAM_API_BASE_URL = "https://api.telegram.org";
const TELEGRAM_BOT_TOKEN_ENV = "TELEGRAM_BOT_TOKEN";
const TELEGRAM_ALERT_CHAT_ID_ENV = "TELEGRAM_ALERT_CHAT_ID";

type SignupAlert = {
	userId: Id<"users">;
	email?: string;
	name?: string;
	providerId?: string;
	createdAt: number;
};

export type RevenueCatLifecycleAlert = {
	eventId: string;
	type: string;
	appUserId: string;
	periodType?: string;
	isTrialConversion?: boolean;
	productId?: string;
	store?: string;
	environment?: string;
	cancelReason?: string;
	expirationAt?: number;
};

function cleanOptional(value: string | undefined) {
	const trimmed = value?.trim();
	return trimmed && trimmed.length > 0 ? trimmed : "unknown";
}

export function buildSignupAlertText(alert: SignupAlert) {
	const createdAt = new Date(alert.createdAt).toISOString();
	return [
		"New Solenne signup",
		`Email: ${cleanOptional(alert.email)}`,
		`Name: ${cleanOptional(alert.name)}`,
		`Provider: ${cleanOptional(alert.providerId)}`,
		`User ID: ${alert.userId}`,
		`Time: ${createdAt}`,
	].join("\n");
}

export function isDevelopmentOwnerAlertSource(siteUrl: string | undefined) {
	const value = siteUrl?.trim();
	if (!value) return false;
	try {
		const hostname = new URL(value).hostname.toLowerCase();
		return (
			hostname === "localhost" ||
			hostname === "127.0.0.1" ||
			hostname === "0.0.0.0" ||
			hostname === "::1"
		);
	} catch {
		return false;
	}
}

function revenueCatLifecycleTitle(alert: RevenueCatLifecycleAlert) {
	if (alert.type === "INITIAL_PURCHASE" && alert.periodType === "TRIAL") {
		return "RevenueCat: free trial started";
	}
	if (alert.type === "RENEWAL" && alert.isTrialConversion === true) {
		return "RevenueCat: trial converted to subscription";
	}
	const titles: Record<string, string> = {
		INITIAL_PURCHASE: "RevenueCat: new subscription",
		RENEWAL: "RevenueCat: subscription renewed",
		CANCELLATION: "RevenueCat: subscription canceled",
		UNCANCELLATION: "RevenueCat: subscription resumed",
		EXPIRATION: "RevenueCat: subscription expired",
		BILLING_ISSUE: "RevenueCat: billing issue",
		PRODUCT_CHANGE: "RevenueCat: plan changed",
		SUBSCRIPTION_PAUSED: "RevenueCat: subscription paused",
		NON_RENEWING_PURCHASE: "RevenueCat: one-time purchase",
		TRANSFER: "RevenueCat: purchase transferred",
	};
	return titles[alert.type];
}

export function buildRevenueCatLifecycleAlertText(
	alert: RevenueCatLifecycleAlert,
): string | null {
	const title = revenueCatLifecycleTitle(alert);
	if (!title) return null;
	const lines = [
		title,
		`User ID: ${alert.appUserId}`,
		`Product: ${cleanOptional(alert.productId)}`,
		`Store: ${cleanOptional(alert.store)}`,
	];
	if (alert.type === "CANCELLATION" && alert.expirationAt !== undefined) {
		lines.push(`Access until: ${new Date(alert.expirationAt).toISOString()}`);
	}
	if (alert.cancelReason) lines.push(`Reason: ${alert.cancelReason}`);
	lines.push(`Event ID: ${alert.eventId}`);
	return lines.join("\n");
}

function shouldSkipOwnerAlert() {
	return (
		env.OWNER_ALERTS_DISABLED === "true" ||
		isDevelopmentOwnerAlertSource(env.SITE_URL)
	);
}

async function sendTelegramOwnerAlert(text: string, description: string) {
	const botToken = env.TELEGRAM_BOT_TOKEN?.trim();
	const chatId = env.TELEGRAM_ALERT_CHAT_ID?.trim();

	if (!botToken || !chatId) {
		console.warn(
			`Skipping ${description}: missing ${TELEGRAM_BOT_TOKEN_ENV} or ${TELEGRAM_ALERT_CHAT_ID_ENV}`,
		);
		return;
	}

	try {
		const response = await fetch(
			`${TELEGRAM_API_BASE_URL}/bot${botToken}/sendMessage`,
			{
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					chat_id: chatId,
					text,
					disable_web_page_preview: true,
				}),
			},
		);

		if (!response.ok) {
			const responseText = await response.text();
			console.warn(
				`${description} failed with Telegram status ${response.status}: ${responseText.slice(0, 500)}`,
			);
		}
	} catch (error) {
		console.warn(`${description} failed`, error);
	}
}

export const sendSignupAlert = internalAction({
	args: {
		userId: v.id("users"),
		email: v.optional(v.string()),
		name: v.optional(v.string()),
		providerId: v.optional(v.string()),
		createdAt: v.number(),
	},
	returns: v.null(),
	handler: async (_ctx, args) => {
		if (shouldSkipOwnerAlert()) return null;
		await sendTelegramOwnerAlert(
			buildSignupAlertText(args),
			"owner signup alert",
		);
		return null;
	},
});

export const sendRevenueCatLifecycleAlert = internalAction({
	args: {
		eventId: v.string(),
		type: v.string(),
		appUserId: v.string(),
		periodType: v.optional(v.string()),
		isTrialConversion: v.optional(v.boolean()),
		productId: v.optional(v.string()),
		store: v.optional(v.string()),
		environment: v.optional(v.string()),
		cancelReason: v.optional(v.string()),
		expirationAt: v.optional(v.number()),
	},
	returns: v.null(),
	handler: async (_ctx, args) => {
		if (shouldSkipOwnerAlert() || args.environment !== "PRODUCTION") {
			return null;
		}
		const text = buildRevenueCatLifecycleAlertText(args);
		if (!text) return null;
		await sendTelegramOwnerAlert(text, "owner RevenueCat lifecycle alert");
		return null;
	},
});
