import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { buildSignupAlertText } from "./owner_alerts";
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
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe("owner alerts", () => {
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
});
