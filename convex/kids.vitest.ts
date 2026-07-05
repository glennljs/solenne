/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { resolveKidNameToKidId } from "./lib/kids";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

const seedHousehold = async (t: ReturnType<typeof convexTest>, now: number) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Planner",
			tokenIdentifier: `test|planner-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Home",
			timezone: "Asia/Singapore",
			createdBy: userId,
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

describe("kids CRUD", () => {
	test("creates kids with distinct auto-picked palette colors", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_000_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const asUser = t.withIdentity(asUserIdentity(userId));

		await asUser.mutation(api.kids.create, { householdId, name: "Maya" });
		await asUser.mutation(api.kids.create, {
			householdId,
			name: "Oliver",
			aliases: [" Ollie ", "", "Ollie"],
		});

		const kids = await asUser.query(api.kids.list, { householdId });
		expect(kids.map((kid) => kid.name)).toEqual(["Maya", "Oliver"]);
		// Second kid must not reuse the first kid's color while the palette has
		// unused tokens.
		expect(kids[0]!.color).not.toBe(kids[1]!.color);
		// Aliases are trimmed and deduped.
		expect(kids[1]!.aliases).toEqual(["Ollie"]);
	});

	test("rejects duplicate active kid names", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_000_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const asUser = t.withIdentity(asUserIdentity(userId));

		await asUser.mutation(api.kids.create, { householdId, name: "Maya" });
		await expect(
			asUser.mutation(api.kids.create, { householdId, name: " maya " }),
		).rejects.toThrow(/already exists/);
	});

	test("archived kids drop out of the default list but stay resolvable", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_000_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const asUser = t.withIdentity(asUserIdentity(userId));

		const { kidId } = await asUser.mutation(api.kids.create, {
			householdId,
			name: "Maya",
		});
		await asUser.mutation(api.kids.archive, { kidId });

		expect(await asUser.query(api.kids.list, { householdId })).toEqual([]);
		const withArchived = await asUser.query(api.kids.list, {
			householdId,
			includeArchived: true,
		});
		expect(withArchived).toHaveLength(1);
		expect(withArchived[0]!.archivedAt).toBeDefined();

		await asUser.mutation(api.kids.unarchive, { kidId });
		expect(await asUser.query(api.kids.list, { householdId })).toHaveLength(1);
	});

	test("rejects kid mutations from non-members", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_000_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const { kidId } = await t
			.withIdentity(asUserIdentity(userId))
			.mutation(api.kids.create, { householdId, name: "Maya" });

		const outsiderId = await t.run(async (ctx) =>
			ctx.db.insert("users", {
				name: "Outsider",
				tokenIdentifier: `test|outsider-${now}`,
				createdAt: now,
				updatedAt: now,
			}),
		);
		await expect(
			t
				.withIdentity(asUserIdentity(outsiderId))
				.mutation(api.kids.rename, { kidId, name: "Nope" }),
		).rejects.toThrow(/Not a member/);
	});
});

describe("item kid tagging", () => {
	test("setKid tags and clears with an edited item event", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_000_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const asUser = t.withIdentity(asUserIdentity(userId));
		const { kidId } = await asUser.mutation(api.kids.create, {
			householdId,
			name: "Maya",
		});
		const { itemId } = await asUser.mutation(api.items.create, {
			householdId,
			type: "task",
			title: "Pack swim kit",
			actionability: "action",
			summary: null,
			location: null,
			dueAt: null,
			startAt: null,
			endAt: null,
			allDay: null,
		});

		await asUser.mutation(api.items.setKid, { itemId, kidId });
		let item = await asUser.query(api.items.getById, { itemId });
		expect(item?.kidId).toBe(kidId);

		await asUser.mutation(api.items.setKid, { itemId, kidId: null });
		item = await asUser.query(api.items.getById, { itemId });
		expect(item?.kidId).toBeUndefined();

		const events = await t.run(async (ctx) =>
			ctx.db
				.query("itemEvents")
				.withIndex("by_itemId", (q) => q.eq("itemId", itemId))
				.collect(),
		);
		const editedEvents = events.filter((event) => event.eventType === "edited");
		expect(editedEvents).toHaveLength(2);
	});

	test("rejects a kid from another household", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_000_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const other = await seedHousehold(t, now + 1);
		const foreignKid = await t
			.withIdentity(asUserIdentity(other.userId))
			.mutation(api.kids.create, {
				householdId: other.householdId,
				name: "Stranger",
			});

		const asUser = t.withIdentity(asUserIdentity(userId));
		await expect(
			asUser.mutation(api.items.create, {
				householdId,
				type: "task",
				title: "Bad tag",
				actionability: "action",
				summary: null,
				location: null,
				kidId: foreignKid.kidId,
				dueAt: null,
				startAt: null,
				endAt: null,
				allDay: null,
			}),
		).rejects.toThrow(/does not belong/);
	});

	test("update leaves the kid tag unchanged when kidId is omitted", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_000_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const asUser = t.withIdentity(asUserIdentity(userId));
		const { kidId } = await asUser.mutation(api.kids.create, {
			householdId,
			name: "Maya",
		});
		const { itemId } = await asUser.mutation(api.items.create, {
			householdId,
			type: "task",
			title: "Pack swim kit",
			actionability: "action",
			summary: null,
			location: null,
			kidId,
			dueAt: null,
			startAt: null,
			endAt: null,
			allDay: null,
		});

		// A pre-kid-tags client edit (no kidId field) must not clear the tag.
		await asUser.mutation(api.items.update, {
			itemId,
			type: "task",
			title: "Pack swim kit and towel",
			actionability: "action",
			summary: null,
			location: null,
			dueAt: null,
			startAt: null,
			endAt: null,
			allDay: null,
		});
		let item = await asUser.query(api.items.getById, { itemId });
		expect(item?.kidId).toBe(kidId);

		// An explicit null clears it.
		await asUser.mutation(api.items.update, {
			itemId,
			type: "task",
			title: "Pack swim kit and towel",
			actionability: "action",
			summary: null,
			location: null,
			kidId: null,
			dueAt: null,
			startAt: null,
			endAt: null,
			allDay: null,
		});
		item = await asUser.query(api.items.getById, { itemId });
		expect(item?.kidId).toBeUndefined();
	});
});

describe("candidate kid tagging", () => {
	const seedCandidate = async (
		t: ReturnType<typeof convexTest>,
		householdId: Id<"households">,
		now: number,
		kidId?: Id<"kids">,
	) =>
		t.run(async (ctx) => {
			const sourceId = await ctx.db.insert("sources", {
				householdId,
				kind: "forwardingEmail",
				status: "active",
				createdAt: now,
				updatedAt: now,
			});
			const messageId = await ctx.db.insert("messages", {
				householdId,
				sourceId,
				status: "processed",
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now,
			});
			const runId = await ctx.db.insert("messageExtractionRuns", {
				messageId,
				householdId,
				sourceId,
				provider: "test",
				model: "test",
				promptVersion: "email-extraction-v12",
				inputHash: "hash",
				status: "completed",
				startedAt: now,
				candidateCount: 1,
			});
			const candidateId = await ctx.db.insert("extractionCandidates", {
				householdId,
				sourceId,
				messageId,
				runId,
				status: "pendingReview",
				itemType: "event",
				title: "Maya's class trip",
				requiresReview: false,
				kidId,
				sourceFingerprint: "fp-1",
				createdAt: now,
				updatedAt: now,
			});
			return { candidateId };
		});

	test("approve carries the candidate kid onto the item", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_000_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const asUser = t.withIdentity(asUserIdentity(userId));
		const { kidId } = await asUser.mutation(api.kids.create, {
			householdId,
			name: "Maya",
		});
		const { candidateId } = await seedCandidate(t, householdId, now, kidId);

		const { itemId } = await asUser.mutation(api.ingestion.approveCandidate, {
			candidateId,
		});
		const item = await asUser.query(api.items.getById, { itemId });
		expect(item?.kidId).toBe(kidId);
	});

	test("setCandidateKid corrects the tag before approval", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_000_000_000;
		const { userId, householdId } = await seedHousehold(t, now);
		const asUser = t.withIdentity(asUserIdentity(userId));
		const maya = await asUser.mutation(api.kids.create, {
			householdId,
			name: "Maya",
		});
		const oliver = await asUser.mutation(api.kids.create, {
			householdId,
			name: "Oliver",
		});
		const { candidateId } = await seedCandidate(
			t,
			householdId,
			now,
			maya.kidId,
		);

		await asUser.mutation(api.ingestion.setCandidateKid, {
			candidateId,
			kidId: oliver.kidId,
		});
		const candidates = await asUser.query(
			api.ingestion.listCandidatesByHousehold,
			{ householdId },
		);
		expect(candidates[0]!.kidId).toBe(oliver.kidId);

		await asUser.mutation(api.ingestion.setCandidateKid, {
			candidateId,
			kidId: null,
		});
		const cleared = await asUser.query(
			api.ingestion.listCandidatesByHousehold,
			{ householdId },
		);
		expect(cleared[0]!.kidId).toBeUndefined();
	});
});

describe("resolveKidNameToKidId", () => {
	const kids = [
		{ kidId: "kid_maya" as Id<"kids">, name: "Maya", aliases: [] },
		{ kidId: "kid_oliver" as Id<"kids">, name: "Oliver", aliases: ["Ollie"] },
	];

	test("matches names and aliases case- and accent-insensitively", () => {
		expect(resolveKidNameToKidId(kids, "maya")).toBe("kid_maya");
		expect(resolveKidNameToKidId(kids, "OLLIE")).toBe("kid_oliver");
		expect(resolveKidNameToKidId(kids, "Máya")).toBe("kid_maya");
	});

	test("drops unknown and ambiguous names silently", () => {
		expect(resolveKidNameToKidId(kids, "Arjun")).toBeUndefined();
		expect(resolveKidNameToKidId(kids, "")).toBeUndefined();
		expect(resolveKidNameToKidId(kids, null)).toBeUndefined();
		const ambiguous = [
			...kids,
			{ kidId: "kid_maya2" as Id<"kids">, name: "Maya R", aliases: ["Maya"] },
		];
		expect(resolveKidNameToKidId(ambiguous, "Maya")).toBeUndefined();
	});
});
