import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const originalEnv = {
	META_CONVERSION_START_AT_MS: process.env.META_CONVERSION_START_AT_MS,
	META_CONVERSIONS_API_ACCESS_TOKEN:
		process.env.META_CONVERSIONS_API_ACCESS_TOKEN,
	META_GRAPH_API_VERSION: process.env.META_GRAPH_API_VERSION,
	META_PIXEL_ID: process.env.META_PIXEL_ID,
	META_TEST_EVENT_CODE: process.env.META_TEST_EVENT_CODE,
};

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

type MetaConversionEventDoc = {
	attempts: number;
	eventId: string;
	eventName: "CompleteRegistration";
	failedAt?: number;
	lastError?: string;
	sentAt?: number;
	status: "reserved" | "sending" | "sent" | "failed";
	userId: Id<"users">;
};

function restoreEnv() {
	for (const [key, value] of Object.entries(originalEnv)) {
		if (value === undefined) {
			delete process.env[key];
		} else {
			process.env[key] = value;
		}
	}
}

async function seedUser(
	t: ReturnType<typeof convexTest>,
	options: { createdAt: number; email?: string },
) {
	return await t.run((ctx) =>
		ctx.db.insert("users", {
			email: options.email ?? "parent@example.com",
			tokenIdentifier: "test|parent",
			createdAt: options.createdAt,
			updatedAt: options.createdAt,
		}),
	);
}

async function readConversionEvent(
	t: ReturnType<typeof convexTest>,
	userId: Id<"users">,
) {
	return await t.run(
		async (ctx) =>
			(
				(await ctx.db
					.query("metaConversionEvents")
					.collect()) as MetaConversionEventDoc[]
			).find(
				(event) =>
					event.userId === userId && event.eventName === "CompleteRegistration",
			) ?? null,
	);
}

beforeEach(() => {
	delete process.env.META_CONVERSION_START_AT_MS;
	delete process.env.META_CONVERSIONS_API_ACCESS_TOKEN;
	delete process.env.META_GRAPH_API_VERSION;
	delete process.env.META_PIXEL_ID;
	delete process.env.META_TEST_EVENT_CODE;
	vi.restoreAllMocks();
});

afterEach(() => {
	vi.unstubAllGlobals();
	restoreEnv();
});

describe("Meta CompleteRegistration conversions", () => {
	test("does not reserve conversions when the start gate is missing", async () => {
		const t = convexTest(schema, modules);
		const userId = await seedUser(t, { createdAt: 1_790_000_000_000 });

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.meta_conversions.reserveCompleteRegistration, {});

		expect(result).toEqual({
			eligible: false,
			reason: "start_gate_missing",
		});
		await t.run(async (ctx) => {
			expect(await ctx.db.query("metaConversionEvents").collect()).toHaveLength(
				0,
			);
		});
	});

	test("excludes users created before the configured start gate", async () => {
		process.env.META_CONVERSION_START_AT_MS = "1790000000001";
		const t = convexTest(schema, modules);
		const userId = await seedUser(t, { createdAt: 1_790_000_000_000 });

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.meta_conversions.reserveCompleteRegistration, {});

		expect(result).toEqual({
			eligible: false,
			reason: "created_before_start_gate",
		});
		expect(await readConversionEvent(t, userId)).toBeNull();
	});

	test("reserves one reusable event id for an eligible user", async () => {
		process.env.META_CONVERSION_START_AT_MS = "1789999999999";
		const t = convexTest(schema, modules);
		const userId = await seedUser(t, { createdAt: 1_790_000_000_000 });
		const authed = t.withIdentity(asUserIdentity(userId));

		const first = await authed.mutation(
			api.meta_conversions.reserveCompleteRegistration,
			{},
		);
		const second = await authed.mutation(
			api.meta_conversions.reserveCompleteRegistration,
			{},
		);

		expect(first.eligible).toBe(true);
		expect(second).toEqual(first);
		const event = await readConversionEvent(t, userId);
		expect(event).toMatchObject({
			attempts: 0,
			eventId: first.eligible ? first.eventId : "",
			eventName: "CompleteRegistration",
			status: "reserved",
			userId,
		});
	});

	test("marks a reserved event failed without calling Meta when server env is missing", async () => {
		process.env.META_CONVERSION_START_AT_MS = "1789999999999";
		const t = convexTest(schema, modules);
		const userId = await seedUser(t, { createdAt: 1_790_000_000_000 });
		const authed = t.withIdentity(asUserIdentity(userId));
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);
		const reservation = await authed.mutation(
			api.meta_conversions.reserveCompleteRegistration,
			{},
		);
		if (!reservation.eligible) throw new Error("expected eligible reservation");

		const result = await authed.action(
			api.meta_conversions.sendCompleteRegistration,
			{
				eventId: reservation.eventId,
				eventSourceUrl: "https://app.solenne.life/sign-up?fbclid=abc",
				fbc: "fb.1.1790000000000.abc",
				fbp: "fb.1.1790000000000.123",
				userAgent: "Vitest",
			},
		);

		expect(result).toEqual({ sent: false, reason: "missing_env" });
		expect(fetchMock).not.toHaveBeenCalled();
		expect(await readConversionEvent(t, userId)).toMatchObject({
			attempts: 1,
			lastError: "missing_env",
			status: "failed",
		});
	});

	test("sends the expected CAPI payload and stores the sent status", async () => {
		process.env.META_CONVERSION_START_AT_MS = "1789999999999";
		process.env.META_CONVERSIONS_API_ACCESS_TOKEN = "capi-token";
		process.env.META_GRAPH_API_VERSION = "v25.0";
		process.env.META_PIXEL_ID = "pixel-123";
		process.env.META_TEST_EVENT_CODE = "TEST123";
		const t = convexTest(schema, modules);
		const userId = await seedUser(t, {
			createdAt: 1_790_000_000_000,
			email: " Parent@Example.COM ",
		});
		const authed = t.withIdentity(asUserIdentity(userId));
		const fetchMock = vi.fn(
			async (_url: string, _init?: RequestInit) =>
				new Response("{}", { status: 200 }),
		);
		vi.stubGlobal("fetch", fetchMock);
		const reservation = await authed.mutation(
			api.meta_conversions.reserveCompleteRegistration,
			{},
		);
		if (!reservation.eligible) throw new Error("expected eligible reservation");

		const result = await authed.action(
			api.meta_conversions.sendCompleteRegistration,
			{
				eventId: reservation.eventId,
				eventSourceUrl: "https://app.solenne.life/onboarding?fbclid=abc",
				fbc: "fb.1.1790000000000.abc",
				fbp: "fb.1.1790000000000.123",
				userAgent: "Vitest Agent",
			},
		);

		expect(result).toEqual({ sent: true });
		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [url, init] = fetchMock.mock.calls[0]!;
		if (!init) throw new Error("expected request init");
		const requestUrl = new URL(String(url));
		expect(requestUrl.origin + requestUrl.pathname).toBe(
			"https://graph.facebook.com/v25.0/pixel-123/events",
		);
		expect(requestUrl.searchParams.get("access_token")).toBe("capi-token");
		expect(init).toMatchObject({
			headers: { "Content-Type": "application/json" },
			method: "POST",
		});

		const body = JSON.parse(String(init.body));
		expect(body).toMatchObject({
			test_event_code: "TEST123",
			data: [
				{
					action_source: "website",
					event_id: reservation.eventId,
					event_name: "CompleteRegistration",
					event_source_url: "https://app.solenne.life/onboarding?fbclid=abc",
					event_time: expect.any(Number),
					user_data: {
						client_user_agent: "Vitest Agent",
						fbc: "fb.1.1790000000000.abc",
						fbp: "fb.1.1790000000000.123",
					},
				},
			],
		});
		const userData = body.data[0].user_data;
		expect(userData.em).toEqual([expect.stringMatching(/^[a-f0-9]{64}$/)]);
		expect(userData.em[0]).not.toBe("parent@example.com");
		expect(userData.external_id).toEqual([
			expect.stringMatching(/^[a-f0-9]{64}$/),
		]);
		expect(userData.external_id[0]).not.toBe(String(userId));
		const event = await readConversionEvent(t, userId);
		expect(event).toMatchObject({
			attempts: 1,
			status: "sent",
			sentAt: expect.any(Number),
		});
		expect(event?.lastError).toBeUndefined();
	});

	test("does not send a duplicate event after a successful send", async () => {
		process.env.META_CONVERSION_START_AT_MS = "1789999999999";
		process.env.META_CONVERSIONS_API_ACCESS_TOKEN = "capi-token";
		process.env.META_PIXEL_ID = "pixel-123";
		const t = convexTest(schema, modules);
		const userId = await seedUser(t, { createdAt: 1_790_000_000_000 });
		const authed = t.withIdentity(asUserIdentity(userId));
		const fetchMock = vi.fn(
			async (_url: string, _init?: RequestInit) =>
				new Response("{}", { status: 200 }),
		);
		vi.stubGlobal("fetch", fetchMock);
		const reservation = await authed.mutation(
			api.meta_conversions.reserveCompleteRegistration,
			{},
		);
		if (!reservation.eligible) throw new Error("expected eligible reservation");

		await expect(
			authed.action(api.meta_conversions.sendCompleteRegistration, {
				eventId: reservation.eventId,
			}),
		).resolves.toEqual({ sent: true });
		fetchMock.mockClear();

		await expect(
			authed.action(api.meta_conversions.sendCompleteRegistration, {
				eventId: reservation.eventId,
			}),
		).resolves.toEqual({ sent: false, reason: "already_sent" });
		await expect(
			authed.mutation(api.meta_conversions.reserveCompleteRegistration, {}),
		).resolves.toEqual({ eligible: false, reason: "already_sent" });
		expect(fetchMock).not.toHaveBeenCalled();
	});

	test("keeps failed sends retryable with the same event id", async () => {
		process.env.META_CONVERSION_START_AT_MS = "1789999999999";
		process.env.META_CONVERSIONS_API_ACCESS_TOKEN = "capi-token";
		process.env.META_PIXEL_ID = "pixel-123";
		const t = convexTest(schema, modules);
		const userId = await seedUser(t, { createdAt: 1_790_000_000_000 });
		const authed = t.withIdentity(asUserIdentity(userId));
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(new Response("bad request", { status: 400 }))
			.mockResolvedValueOnce(new Response("{}", { status: 200 }));
		vi.stubGlobal("fetch", fetchMock);
		const reservation = await authed.mutation(
			api.meta_conversions.reserveCompleteRegistration,
			{},
		);
		if (!reservation.eligible) throw new Error("expected eligible reservation");

		await expect(
			authed.action(api.meta_conversions.sendCompleteRegistration, {
				eventId: reservation.eventId,
			}),
		).resolves.toEqual({ sent: false, reason: "request_failed" });
		expect(await readConversionEvent(t, userId)).toMatchObject({
			attempts: 1,
			lastError: "status_400:bad request",
			status: "failed",
		});

		await expect(
			authed.mutation(api.meta_conversions.reserveCompleteRegistration, {}),
		).resolves.toEqual(reservation);
		await expect(
			authed.action(api.meta_conversions.sendCompleteRegistration, {
				eventId: reservation.eventId,
			}),
		).resolves.toEqual({ sent: true });
		expect(await readConversionEvent(t, userId)).toMatchObject({
			attempts: 2,
			status: "sent",
		});
		expect(warn).toHaveBeenCalledWith(
			"[meta-conversions] send rejected",
			expect.objectContaining({
				eventName: "CompleteRegistration",
				status: 400,
			}),
		);
	});
});
