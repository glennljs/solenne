import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalAction } from "./_generated/server";

const TELEGRAM_API_BASE_URL = "https://api.telegram.org";
const TELEGRAM_BOT_TOKEN_ENV = "TELEGRAM_BOT_TOKEN";
const TELEGRAM_ALERT_CHAT_ID_ENV = "TELEGRAM_ALERT_CHAT_ID";
const OWNER_ALERTS_DISABLED_ENV = "OWNER_ALERTS_DISABLED";

type SignupAlert = {
	userId: Id<"users">;
	email?: string;
	name?: string;
	providerId?: string;
	createdAt: number;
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
		if (process.env[OWNER_ALERTS_DISABLED_ENV] === "true") {
			return null;
		}

		const botToken = process.env[TELEGRAM_BOT_TOKEN_ENV]?.trim();
		const chatId = process.env[TELEGRAM_ALERT_CHAT_ID_ENV]?.trim();

		if (!botToken || !chatId) {
			console.warn(
				`Skipping owner signup alert: missing ${TELEGRAM_BOT_TOKEN_ENV} or ${TELEGRAM_ALERT_CHAT_ID_ENV}`,
			);
			return null;
		}

		try {
			const response = await fetch(
				`${TELEGRAM_API_BASE_URL}/bot${botToken}/sendMessage`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						chat_id: chatId,
						text: buildSignupAlertText(args),
						disable_web_page_preview: true,
					}),
				},
			);

			if (!response.ok) {
				const responseText = await response.text();
				console.warn(
					`Owner signup alert failed with Telegram status ${response.status}: ${responseText.slice(0, 500)}`,
				);
			}
		} catch (error) {
			console.warn("Owner signup alert failed", error);
		}

		return null;
	},
});
