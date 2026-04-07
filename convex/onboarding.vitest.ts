import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

const seedCreatorHousehold = async (
	t: ReturnType<typeof convexTest>,
	now: number,
) =>
	t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {
			name: "Creator",
			tokenIdentifier: `test|creator-${now}`,
			createdAt: now,
			updatedAt: now,
		});
		const householdId = await ctx.db.insert("households", {
			name: "Oak House",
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
		const sourceId = await ctx.db.insert("sources", {
			householdId,
			createdBy: userId,
			kind: "forwardingEmail",
			status: "active",
			forwardingAddress: "oak-house@inbox.solenne.life",
			connectionEmail: "oak-house@inbox.solenne.life",
			createdAt: now,
			updatedAt: now,
		});

		return { userId, householdId, sourceId };
	});

describe("onboarding forwarding filter step", () => {
	test("surfaces recent Gmail forwarding verification details for the creator", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const seeded = await seedCreatorHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("messages", {
				householdId: seeded.householdId,
				sourceId: seeded.sourceId,
				status: "archived",
				subject: "Gmail Forwarding Confirmation",
				fromAddress: "forwarding-noreply@google.com",
				snippet: "Enter confirmation code 654321 to complete setup.",
				normalizedText:
					"Add a forwarding address in Gmail.\nUse confirmation code 654321.\nOpen https://mail.google.com/mail/u/0/#settings/fwdandpop to finish.",
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now + 1_000,
			});
		});

		const result = await t
			.withIdentity(asUserIdentity(seeded.userId))
			.query(api.onboarding.getForwardingFilterStepState, {});

		expect(result.applicability).toBe("pending");
		expect(result.forwardingAddress).toBe("oak-house@inbox.solenne.life");
		expect(result.gmailVerification?.confirmationCode).toBe("654321");
		expect(result.gmailVerification?.confirmationUrl).toContain(
			"https://mail.google.com",
		);
	});

	test("prefers the HTML href when text normalization truncates the Gmail confirmation link", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const seeded = await seedCreatorHousehold(t, now);

		await t.run(async (ctx) => {
			await ctx.db.insert("messages", {
				householdId: seeded.householdId,
				sourceId: seeded.sourceId,
				status: "archived",
				subject: "Gmail Forwarding Confirmation",
				fromAddress: "forwarding-noreply@google.com",
				snippet: "Confirm forwarding in Gmail.",
				normalizedText: "Open https://mail-settings.google.co",
				normalizedHtml:
					'<p><a href="https://mail-settings.google.com/mail/vf-%5BANGjdJ8mjxGO-QnuH3NnW1i5fCsHvbK6NQt7Z-hACHGQAi2g7GPxNfLpQpA1Gu32n_UPFPI_jkKw7LV9MgEqcPYrCozbs66dHpRdISxN9A%5D-NBoduuBIkycXlGFSxOAa0FNDCIs">Confirm</a></p>',
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now + 1_500,
			});
		});

		const result = await t
			.withIdentity(asUserIdentity(seeded.userId))
			.query(api.onboarding.getForwardingFilterStepState, {});

		expect(result.gmailVerification?.confirmationUrl).toBe(
			"https://mail-settings.google.com/mail/vf-%5BANGjdJ8mjxGO-QnuH3NnW1i5fCsHvbK6NQt7Z-hACHGQAi2g7GPxNfLpQpA1Gu32n_UPFPI_jkKw7LV9MgEqcPYrCozbs66dHpRdISxN9A%5D-NBoduuBIkycXlGFSxOAa0FNDCIs",
		);
	});

	test("archives recognized Gmail forwarding verification emails before extraction", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const seeded = await seedCreatorHousehold(t, now);

		const messageId = await t.run(async (ctx) =>
			ctx.db.insert("messages", {
				householdId: seeded.householdId,
				sourceId: seeded.sourceId,
				status: "received",
				subject: "Gmail Forwarding Confirmation",
				normalizedText:
					"Confirm forwarding to Solenne.\nVerification code 123456.\nhttps://mail.google.com/mail/u/0/#settings/fwdandpop",
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now + 2_000,
			}),
		);

		await t.mutation(internal.ingestion.onMessageIngested, { messageId });

		await t.run(async (ctx) => {
			const message = await ctx.db.get(messageId);
			expect(message?.status).toBe("archived");
			expect(message?.processedAt).toBeTypeOf("number");
		});
	});

	test("persists completion state when the creator confirms setup", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const seeded = await seedCreatorHousehold(t, now);

		await t
			.withIdentity(asUserIdentity(seeded.userId))
			.mutation(api.onboarding.completeForwardingFilterStep, {
				outcome: "confirmed",
			});

		await t.run(async (ctx) => {
			const user = await ctx.db.get(seeded.userId);
			expect(user?.forwardingFilterOnboardingStatus).toBe("confirmed");
			expect(user?.forwardingFilterOnboardingCompletedAt).toBeTypeOf("number");
			expect(user?.onboardingCompletedAt).toBeTypeOf("number");
		});
	});
});
