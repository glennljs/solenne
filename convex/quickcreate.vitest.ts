import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

const seedHousehold = async (
	t: ReturnType<typeof convexTest>,
	now: number,
	aiUsageCap: "unlimited" | number = "unlimited",
) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Planner",
			tokenIdentifier: `test|quick-create-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Home",
			timezone: "Asia/Singapore",
			dateFormatPreference: "day_month",
			createdBy: userId,
			aiUsageCap,
			createdAt: now,
			updatedAt: now,
		});
		await ctx.db.insert("householdMembers", {
			householdId,
			userId,
			role: "owner",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});
		return { userId, householdId };
	});

const addHouseholdMember = async (
	t: ReturnType<typeof convexTest>,
	args: {
		householdId: Id<"households">;
		now: number;
		name: string;
		email: string;
	},
) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: args.name,
			email: args.email,
			tokenIdentifier: `test|quick-create-${args.email}-${args.now}`,
			createdAt: args.now,
			updatedAt: args.now,
		});
		await ctx.db.insert("householdMembers", {
			householdId: args.householdId,
			userId,
			userName: args.name,
			userEmail: args.email,
			role: "member",
			status: "active",
			createdAt: args.now,
			joinedAt: args.now,
		});
		return userId;
	});

function setupProviderEnv() {
	vi.stubEnv("EMAIL_EXTRACTION_PROVIDER", "openrouter");
	vi.stubEnv("OPENROUTER_API_KEY", "sk-test");
	vi.stubEnv("OPENROUTER_MODEL", "test/model");
	vi.stubEnv("OPENROUTER_BASE_URL", "https://openrouter.test/api/v1");
}

function mockOpenRouterPayload(payload: unknown) {
	const fetchMock = vi.fn(
		async (
			_input: RequestInfo | URL,
			_init?: RequestInit,
		): Promise<Response> => {
			return new Response(
				JSON.stringify({
					choices: [
						{
							message: {
								content: JSON.stringify(payload),
							},
						},
					],
				}),
				{ status: 200 },
			);
		},
	);
	vi.stubGlobal("fetch", fetchMock);
	return fetchMock;
}

afterEach(() => {
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});

describe("quickCreate.parse", () => {
	test("parses natural-language text into confirmed-save drafts", async () => {
		setupProviderEnv();
		const fetchMock = mockOpenRouterPayload({
			drafts: [
				{
					actionability: "action",
					itemType: "payment",
					title: "Pay school fees",
					summary: null,
					location: null,
					dueText: "2026-06-05",
					startText: null,
					endText: null,
					allDay: null,
					confidenceScore: 0.92,
					requiresReview: false,
					evidenceText: "pay school fees 2026-06-05",
				},
				{
					actionability: "action",
					itemType: "task",
					title: "Book dentist appointment",
					summary: null,
					location: null,
					dueText: "2026-06-10",
					startText: null,
					endText: null,
					allDay: null,
					confidenceScore: 0.86,
					requiresReview: false,
					evidenceText: "book dentist 2026-06-10",
				},
			],
			needsClarification: null,
		});
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.quickcreate.parse, {
				householdId,
				text: "pay school fees 2026-06-05 and book dentist 2026-06-10",
				requestId: "req-ok",
			});

		expect(result.status).toBe("ok");
		if (result.status !== "ok") throw new Error("Expected ok result");
		expect(result.needsClarification).toBeNull();
		expect(
			result.drafts.map((draft: { title: string }) => draft.title),
		).toEqual(["Pay school fees", "Book dentist appointment"]);
		expect(
			result.drafts.map(
				(draft: { ownerUserId?: Id<"users"> | null }) => draft.ownerUserId,
			),
		).toEqual([userId, userId]);
		expect(result.drafts[0]).toMatchObject({
			type: "payment",
			actionability: "action",
			dueAt: Date.parse("2026-06-05T00:00:00+08:00"),
			allDay: true,
			confidenceScore: 0.92,
			requiresReview: false,
			ambiguousTimingText: null,
		});
		expect(fetchMock).toHaveBeenCalledTimes(1);
		const requestInit = fetchMock.mock.calls[0]?.[1];
		const requestBody = JSON.parse(String(requestInit?.body ?? "{}"));
		expect(requestBody.response_format.json_schema.name).toBe(
			"instruction_extraction_response",
		);

		await t.run(async (ctx) => {
			const [run] = await ctx.db
				.query("quickCreateRuns")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(1);
			expect(run).toMatchObject({
				actorUserId: userId,
				requestId: "req-ok",
				status: "completed",
				draftCount: 2,
				promptVersion: "instruction-extraction-v3",
			});

			const usage = await ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId),
				)
				.unique();
			expect(usage).toMatchObject({
				completedUnits: 1,
				reservedUnits: 0,
			});
		});
	});

	test("folds task-typed prep into the parent event draft", async () => {
		setupProviderEnv();
		mockOpenRouterPayload({
			drafts: [
				{
					actionability: "action",
					itemType: "event",
					title: "Tennis practice",
					summary: "Practice this Friday afternoon at 5pm at Sports Hub",
					location: "Sports Hub",
					dueText: null,
					startText: "this Friday afternoon at 5pm",
					endText: null,
					allDay: false,
					confidenceScore: 0.9,
					requiresReview: true,
					evidenceText:
						"tennis practice this friday afternoon at 5pm at Sports Hub",
				},
				{
					actionability: "action",
					itemType: "task",
					title: "Bring racket and water for tennis practice",
					summary: null,
					location: null,
					dueText: null,
					startText: null,
					endText: null,
					allDay: null,
					confidenceScore: 0.82,
					requiresReview: false,
					evidenceText: "reminder to bring racket and water",
				},
			],
			needsClarification: null,
		});
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.quickcreate.parse, {
				householdId,
				text: "create tennis practice this friday afternoon at 5pm at Sports Hub. reminder to bring racket and water",
				requestId: "req-prep-merge",
			});

		expect(result.status).toBe("ok");
		if (result.status !== "ok") throw new Error("Expected ok result");
		expect(result.drafts).toHaveLength(1);
		expect(result.drafts[0]).toMatchObject({
			type: "event",
			title: "Tennis practice",
			summary:
				"Practice this Friday afternoon at 5pm at Sports Hub. Bring racket and water for tennis practice.",
			location: "Sports Hub",
		});

		await t.run(async (ctx) => {
			const [run] = await ctx.db
				.query("quickCreateRuns")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(1);
			expect(run).toMatchObject({
				requestId: "req-prep-merge",
				status: "completed",
				draftCount: 1,
				promptVersion: "instruction-extraction-v3",
			});
		});
	});

	test("resolves clear assignee phrases to an active household member", async () => {
		setupProviderEnv();
		const fetchMock = mockOpenRouterPayload({
			drafts: [
				{
					actionability: "action",
					itemType: "event",
					title: "Tennis practice",
					summary: null,
					location: null,
					dueText: null,
					startText: "7pm",
					endText: null,
					allDay: false,
					confidenceScore: 0.9,
					requiresReview: false,
					evidenceText: "Tennis practice at 7pm",
				},
			],
			needsClarification: null,
		});
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);
		const jordanId = await addHouseholdMember(t, {
			householdId,
			now,
			name: "Jordan Lee",
			email: "jordan@example.com",
		});
		await addHouseholdMember(t, {
			householdId,
			now,
			name: "Alex Kim",
			email: "alex@example.com",
		});

		for (const [index, text] of [
			"Tennis practice at 7pm for Jordan",
			"Tennis practice assigned to Jordan",
		].entries()) {
			const result = await t
				.withIdentity(asUserIdentity(userId))
				.action(api.quickcreate.parse, {
					householdId,
					text,
					requestId: `req-assignee-${index}`,
				});

			expect(result.status).toBe("ok");
			if (result.status !== "ok") throw new Error("Expected ok result");
			expect(result.drafts).toHaveLength(1);
			expect(result.drafts[0]).toMatchObject({
				type: "event",
				title: "Tennis practice",
				ownerUserId: jordanId,
			});
		}

		const ambiguousResult = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.quickcreate.parse, {
				householdId,
				text: "Tennis practice at 7pm for Jordan and Alex",
				requestId: "req-assignee-ambiguous",
			});

		expect(ambiguousResult.status).toBe("ok");
		if (ambiguousResult.status !== "ok") {
			throw new Error("Expected ok result");
		}
		expect(ambiguousResult.drafts[0]).toMatchObject({
			ownerUserId: null,
		});

		expect(fetchMock).toHaveBeenCalledTimes(3);
	});

	test("returns capped without calling the provider", async () => {
		setupProviderEnv();
		const fetchMock = mockOpenRouterPayload({
			drafts: [],
			needsClarification: null,
		});
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now, 0);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.quickcreate.parse, {
				householdId,
				text: "pay school fees Friday",
				requestId: "req-capped",
			});

		expect(result).toMatchObject({
			status: "capped",
			meter: {
				cap: 0,
				completedUnits: 0,
				reservedUnits: 0,
				remainingUnits: 0,
			},
		});
		expect(fetchMock).not.toHaveBeenCalled();
	});

	test("releases the meter reservation on provider failure", async () => {
		setupProviderEnv();
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => new Response("upstream failed", { status: 500 })),
		);
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.quickcreate.parse, {
				householdId,
				text: "pay school fees Friday",
				requestId: "req-error",
			});

		expect(result).toEqual({ status: "error", code: "provider_failed" });

		await t.run(async (ctx) => {
			const [run] = await ctx.db
				.query("quickCreateRuns")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(1);
			expect(run).toMatchObject({
				requestId: "req-error",
				status: "failed",
				errorMessage: "provider_failed",
			});
			const usage = await ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId),
				)
				.unique();
			expect(usage).toMatchObject({
				completedUnits: 0,
				reservedUnits: 0,
			});
			const [reservation] = await ctx.db
				.query("aiUsageReservations")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId).eq("status", "released"),
				)
				.take(1);
			expect(reservation?.opKey).toBe(`nlCreate:${run?._id}`);
		});
	});

	test("returns parse_failed for malformed provider payloads", async () => {
		setupProviderEnv();
		mockOpenRouterPayload({
			candidates: [],
			noCandidateReason: "other",
		});
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.quickcreate.parse, {
				householdId,
				text: "pay school fees Friday",
				requestId: "req-parse-error",
			});

		expect(result).toEqual({ status: "error", code: "parse_failed" });

		await t.run(async (ctx) => {
			const [run] = await ctx.db
				.query("quickCreateRuns")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(1);
			expect(run).toMatchObject({
				requestId: "req-parse-error",
				status: "failed",
				errorMessage: "parse_failed",
			});
			const usage = await ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId),
				)
				.unique();
			expect(usage).toMatchObject({
				completedUnits: 0,
				reservedUnits: 0,
			});
		});
	});

	test("returns clarification text for empty draft responses", async () => {
		setupProviderEnv();
		mockOpenRouterPayload({
			drafts: [],
			needsClarification: "Which bill should I add?",
		});
		const t = convexTest(schema, modules);
		const now = Date.parse("2026-06-03T00:00:00Z");
		const { userId, householdId } = await seedHousehold(t, now);

		const result = await t
			.withIdentity(asUserIdentity(userId))
			.action(api.quickcreate.parse, {
				householdId,
				text: "add that bill",
				requestId: "req-clarify",
			});

		expect(result).toEqual({
			status: "ok",
			drafts: [],
			needsClarification: "Which bill should I add?",
		});
	});
});
