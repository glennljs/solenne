import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
	buildRevenueCatLifecycleAlertText,
	buildSignupAlertText,
	isDevelopmentOwnerAlertSource,
} from "./owner_alerts";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

async function createUserId() {
	const t = convexTest(schema, modules);
	const userId = await t.run((ctx) =>
		ctx.db.insert("users", {
			email: "user@example.com",
			createdAt: Date.now(),
			updatedAt: Date.now(),
		}),
	);
	return { t, userId };
}

beforeEach(() => {
	delete process.env.TELEGRAM_BOT_TOKEN;
	delete process.env.TELEGRAM_ALERT_CHAT_ID;
	delete process.env.OWNER_ALERTS_DISABLED;
	delete process.env.SITE_URL;
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe("owner alerts", () => {
	test("recognizes local dev server URLs", () => {
		expect(isDevelopmentOwnerAlertSource("http://localhost:5173")).toBe(true);
		expect(isDevelopmentOwnerAlertSource("http://127.0.0.1:5173")).toBe(true);
		expect(isDevelopmentOwnerAlertSource("https://app.solenne.life")).toBe(
			false,
		);
	});

	test("builds a readable signup alert", () => {
		const text = buildSignupAlertText({
			userId: "users:test" as Id<"users">,
			email: "user@example.com",
			name: "Test Parent",
			providerId: "password",
			createdAt: Date.UTC(2026, 4, 18, 1, 2, 3),
		});

		expect(text).toContain("New Solenne signup");
		expect(text).toContain("Email: user@example.com");
		expect(text).toContain("Name: Test Parent");
		expect(text).toContain("Provider: password");
		expect(text).toContain("Time: 2026-05-18T01:02:03.000Z");
	});

	test("skips Telegram delivery when alert env is missing", async () => {
		const { t, userId } = await createUserId();
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

		const result = await t.action(internal.owner_alerts.sendSignupAlert, {
			userId,
			email: "user@example.com",
			providerId: "password",
			createdAt: Date.UTC(2026, 4, 18, 1, 2, 3),
		});

		expect(result).toBeNull();
		expect(fetchMock).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith(
			"Skipping owner signup alert: missing TELEGRAM_BOT_TOKEN or TELEGRAM_ALERT_CHAT_ID",
		);
	});

	test("sends signup alerts to Telegram", async () => {
		process.env.TELEGRAM_BOT_TOKEN = "123:token";
		process.env.TELEGRAM_ALERT_CHAT_ID = "456";
		process.env.SITE_URL = "https://app.solenne.life";
		const { t, userId } = await createUserId();
		const fetchMock = vi
			.fn()
			.mockResolvedValue(new Response("{}", { status: 200 }));
		vi.stubGlobal("fetch", fetchMock);

		const result = await t.action(internal.owner_alerts.sendSignupAlert, {
			userId,
			email: "user@example.com",
			name: "Test Parent",
			providerId: "password",
			createdAt: Date.UTC(2026, 4, 18, 1, 2, 3),
		});

		expect(result).toBeNull();
		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [url, init] = fetchMock.mock.calls[0];
		expect(url).toBe("https://api.telegram.org/bot123:token/sendMessage");
		expect(init).toMatchObject({
			method: "POST",
			headers: { "Content-Type": "application/json" },
		});
		expect(JSON.parse(init.body)).toMatchObject({
			chat_id: "456",
			text: expect.stringContaining("New Solenne signup"),
			disable_web_page_preview: true,
		});
	});

	test("does not send owner alerts from the dev server", async () => {
		process.env.TELEGRAM_BOT_TOKEN = "123:token";
		process.env.TELEGRAM_ALERT_CHAT_ID = "456";
		process.env.SITE_URL = "http://localhost:5173";
		const { t, userId } = await createUserId();
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		await t.action(internal.owner_alerts.sendSignupAlert, {
			userId,
			createdAt: Date.UTC(2026, 4, 18, 1, 2, 3),
		});

		expect(fetchMock).not.toHaveBeenCalled();
	});

	test("builds trial and cancellation lifecycle alerts", () => {
		expect(
			buildRevenueCatLifecycleAlertText({
				eventId: "evt_trial",
				type: "INITIAL_PURCHASE",
				appUserId: "users:one",
				periodType: "TRIAL",
				productId: "household_monthly",
				store: "APP_STORE",
			}),
		).toContain("RevenueCat: free trial started");

		const cancellation = buildRevenueCatLifecycleAlertText({
			eventId: "evt_cancel",
			type: "CANCELLATION",
			appUserId: "users:one",
			expirationAt: Date.UTC(2026, 5, 1),
		});
		expect(cancellation).toContain("RevenueCat: subscription canceled");
		expect(cancellation).toContain("Access until: 2026-06-01T00:00:00.000Z");
		expect(
			buildRevenueCatLifecycleAlertText({
				eventId: "evt_conversion",
				type: "RENEWAL",
				appUserId: "users:one",
				isTrialConversion: true,
			}),
		).toContain("RevenueCat: trial converted to subscription");
	});

	test("sends production RevenueCat lifecycle alerts but ignores sandbox", async () => {
		process.env.TELEGRAM_BOT_TOKEN = "123:token";
		process.env.TELEGRAM_ALERT_CHAT_ID = "456";
		process.env.SITE_URL = "https://app.solenne.life";
		const { t } = await createUserId();
		const fetchMock = vi
			.fn()
			.mockResolvedValue(new Response("{}", { status: 200 }));
		vi.stubGlobal("fetch", fetchMock);

		await t.action(internal.owner_alerts.sendRevenueCatLifecycleAlert, {
			eventId: "evt_prod",
			type: "INITIAL_PURCHASE",
			appUserId: "users:one",
			periodType: "TRIAL",
			productId: "household_monthly",
			store: "APP_STORE",
			environment: "PRODUCTION",
		});
		await t.action(internal.owner_alerts.sendRevenueCatLifecycleAlert, {
			eventId: "evt_sandbox",
			type: "INITIAL_PURCHASE",
			appUserId: "users:one",
			periodType: "TRIAL",
			productId: "household_monthly",
			store: "APP_STORE",
			environment: "SANDBOX",
		});

		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
			text: expect.stringContaining("RevenueCat: free trial started"),
		});
	});
});
