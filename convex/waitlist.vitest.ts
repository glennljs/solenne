import aggregateTest from "@convex-dev/aggregate/test";
import { register as registerMigrationsComponent } from "@convex-dev/migrations/test";
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import { waitlistAggregate } from "./lib/waitlistAggregate";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

describe("waitlist", () => {
	test("joinWaitlist is deprecated and does not create entries", async () => {
		const t = convexTest(schema, modules);
		aggregateTest.register(t, "waitlistAggregate");

		const result = await t.mutation(api.waitlist.joinWaitlist, {
			email: "parent@example.com",
			hookVariant: "hero",
		});

		expect(result).toEqual({
			joined: false,
			message: "The waitlist is closed. You can now create an account instead.",
		});

		const entries = await t.run(async (ctx) => {
			return await ctx.db.query("waitlist").collect();
		});
		expect(entries).toHaveLength(0);
	});

	test("getWaitlistCount returns the full count before stats are backfilled", async () => {
		const t = convexTest(schema, modules);
		aggregateTest.register(t, "waitlistAggregate");
		registerMigrationsComponent(t);
		const total = 550;
		const now = 1_712_400_000_000;

		await t.run(async (ctx) => {
			for (let index = 0; index < total; index += 1) {
				await ctx.db.insert("waitlist", {
					email: `family-${index}@example.com`,
					submittedAt: now + index,
				});
			}
		});

		await t.mutation(internal.migrations.runBackfillWaitlistAggregate, {
			batchSize: 1_000,
		});

		const count = await t.query(api.waitlist.getWaitlistCount, {});

		expect(count).toBe(total);
	});

	test("waitlist aggregate backfill is idempotent", async () => {
		const t = convexTest(schema, modules);
		aggregateTest.register(t, "waitlistAggregate");
		registerMigrationsComponent(t);
		const now = 1_712_500_000_000;

		await t.run(async (ctx) => {
			for (let index = 0; index < 3; index += 1) {
				await ctx.db.insert("waitlist", {
					email: `existing-${index}@example.com`,
					submittedAt: now + index,
				});
			}
		});

		await t.mutation(internal.migrations.runBackfillWaitlistAggregate, {
			batchSize: 10,
		});
		await t.mutation(internal.migrations.runBackfillWaitlistAggregate, {
			batchSize: 10,
		});

		const count = await t.query(api.waitlist.getWaitlistCount, {});
		expect(count).toBe(3);

		const aggregateCount = await t.run(async (ctx) => {
			return await waitlistAggregate.count(ctx);
		});
		expect(aggregateCount).toBe(3);
	});
});
