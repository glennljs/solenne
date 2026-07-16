import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

// Some tests below toggle ENFORCE_BILLING; restore it so the default
// (enforcement off) tests in this file are unaffected by ordering.
afterEach(() => {
	vi.unstubAllEnvs();
});

const asUserIdentity = (userId: Id<"users">) => ({
	subject: `${userId}|test-session`,
	tokenIdentifier: `test|${userId}`,
});

// getForwardingFilterStepState returns a discriminated union; these tests always
// drive the creator-with-household path, so narrow to the forwarding member.
const asForwardingDetails = <T extends { applicability: string }>(state: T) => {
	if (
		state.applicability !== "pending" &&
		state.applicability !== "completed"
	) {
		throw new Error(
			`Expected forwarding details, received "${state.applicability}"`,
		);
	}
	return state as Extract<T, { applicability: "pending" | "completed" }>;
};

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
		const sourceId = await ctx.db.insert("sources", {
			householdId,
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
			const messageId = await ctx.db.insert("messages", {
				householdId: seeded.householdId,
				sourceId: seeded.sourceId,
				status: "archived",
				subject: "Gmail Forwarding Confirmation",
				fromAddress: "forwarding-noreply@google.com",
				snippet: "Confirm forwarding to complete setup.",
				normalizedText:
					"Add a forwarding address in Gmail.\nClick the link below to confirm the request:\nhttps://mail-settings.google.com/mail/vf-%5BANGjdJ-abc123%5D-token",
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now + 1_000,
			});
			await ctx.db.insert("gmailForwardingVerifications", {
				householdId: seeded.householdId,
				sourceId: seeded.sourceId,
				messageId,
				status: "link",
				subject: "Gmail Forwarding Confirmation",
				fromAddress: "forwarding-noreply@google.com",
				confirmationUrl:
					"https://mail-settings.google.com/mail/vf-%5BANGjdJ-abc123%5D-token",
				receivedAt: now + 1_000,
				detectedAt: now + 1_001,
				parseVersion: 2,
			});
		});

		const result = asForwardingDetails(
			await t
				.withIdentity(asUserIdentity(seeded.userId))
				.query(api.onboarding.getForwardingFilterStepState, {}),
		);

		expect(result.applicability).toBe("pending");
		expect(result.forwardingAddress).toBe("oak-house@inbox.solenne.life");
		expect(result.gmailVerification?.status).toBe("link");
		expect(result.gmailVerification?.confirmationUrl).toBe(
			"https://mail-settings.google.com/mail/vf-%5BANGjdJ-abc123%5D-token",
		);
	});

	test("prefers the HTML href when text normalization truncates the Gmail confirmation link", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const seeded = await seedCreatorHousehold(t, now);

		await t.run(async (ctx) => {
			const messageId = await ctx.db.insert("messages", {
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
			await ctx.db.insert("gmailForwardingVerifications", {
				householdId: seeded.householdId,
				sourceId: seeded.sourceId,
				messageId,
				status: "link",
				subject: "Gmail Forwarding Confirmation",
				fromAddress: "forwarding-noreply@google.com",
				confirmationUrl:
					"https://mail-settings.google.com/mail/vf-%5BANGjdJ8mjxGO-QnuH3NnW1i5fCsHvbK6NQt7Z-hACHGQAi2g7GPxNfLpQpA1Gu32n_UPFPI_jkKw7LV9MgEqcPYrCozbs66dHpRdISxN9A%5D-NBoduuBIkycXlGFSxOAa0FNDCIs",
				receivedAt: now + 1_500,
				detectedAt: now + 1_501,
				parseVersion: 2,
			});
		});

		const result = asForwardingDetails(
			await t
				.withIdentity(asUserIdentity(seeded.userId))
				.query(api.onboarding.getForwardingFilterStepState, {}),
		);

		expect(result.gmailVerification?.status).toBe("link");
		expect(result.gmailVerification?.confirmationUrl).toBe(
			"https://mail-settings.google.com/mail/vf-%5BANGjdJ8mjxGO-QnuH3NnW1i5fCsHvbK6NQt7Z-hACHGQAi2g7GPxNfLpQpA1Gu32n_UPFPI_jkKw7LV9MgEqcPYrCozbs66dHpRdISxN9A%5D-NBoduuBIkycXlGFSxOAa0FNDCIs",
		);
	});

	test("recognizes direct Gmail confirmation links even without english forwarding copy", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const seeded = await seedCreatorHousehold(t, now);

		const messageId = await t.run(async (ctx) =>
			ctx.db.insert("messages", {
				householdId: seeded.householdId,
				sourceId: seeded.sourceId,
				status: "received",
				subject: "Review this request",
				fromAddress: "forwarding-noreply@google.com",
				normalizedHtml:
					'<p><a href="https://mail-settings.google.com/mail/vf-%5BANGjdJ-xyz789%5D-token">Review request</a></p>',
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now + 2_000,
			}),
		);

		await t.mutation(internal.ingestion.onMessageIngested, { messageId });

		await t.run(async (ctx) => {
			const message = await ctx.db.get(messageId);
			const verification = await ctx.db
				.query("gmailForwardingVerifications")
				.withIndex("by_messageId", (q) => q.eq("messageId", messageId))
				.unique();
			expect(message?.status).toBe("archived");
			expect(message?.processedAt).toBeTypeOf("number");
			expect(verification?.status).toBe("link");
			expect(verification?.confirmationUrl).toBe(
				"https://mail-settings.google.com/mail/vf-%5BANGjdJ-xyz789%5D-token",
			);
		});
	});

	test("surfaces a confirmation code when Gmail sends a verification email without a direct link", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const seeded = await seedCreatorHousehold(t, now);

		const messageId = await t.run(async (ctx) =>
			ctx.db.insert("messages", {
				householdId: seeded.householdId,
				sourceId: seeded.sourceId,
				status: "received",
				subject: "Gmail Forwarding Confirmation",
				fromAddress: "forwarding-noreply@google.com",
				normalizedText:
					"Add a forwarding address in Gmail.\nYour confirmation code is 847291.\nEnter it in Gmail to finish setup.",
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now + 3_000,
			}),
		);

		await t.mutation(internal.ingestion.onMessageIngested, { messageId });

		const result = asForwardingDetails(
			await t
				.withIdentity(asUserIdentity(seeded.userId))
				.query(api.onboarding.getForwardingFilterStepState, {}),
		);

		expect(result.gmailVerification?.status).toBe("code");
		expect(result.gmailVerification?.confirmationCode).toBe("847291");
		expect(result.gmailVerification?.confirmationUrl).toBeUndefined();
	});

	test("keeps a persisted verification visible after newer inbox traffic arrives", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const seeded = await seedCreatorHousehold(t, now);

		const verificationMessageId = await t.run(async (ctx) =>
			ctx.db.insert("messages", {
				householdId: seeded.householdId,
				sourceId: seeded.sourceId,
				status: "received",
				subject: "Gmail Forwarding Confirmation",
				fromAddress: "forwarding-noreply@google.com",
				normalizedText:
					"Confirm forwarding.\nhttps://mail-settings.google.com/mail/vf-%5BANGjdJ-persisted%5D-token",
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				receivedAt: now + 4_000,
			}),
		);

		await t.mutation(internal.ingestion.onMessageIngested, {
			messageId: verificationMessageId,
		});

		await t.run(async (ctx) => {
			for (let index = 0; index < 15; index += 1) {
				await ctx.db.insert("messages", {
					householdId: seeded.householdId,
					sourceId: seeded.sourceId,
					status: "received",
					subject: `School update ${index + 1}`,
					fromAddress: "principal@example.edu",
					normalizedText: "A normal forwarded message.",
					contentTruncated: false,
					hasAttachments: false,
					attachmentCount: 0,
					receivedAt: now + 5_000 + index,
				});
			}
		});

		const result = asForwardingDetails(
			await t
				.withIdentity(asUserIdentity(seeded.userId))
				.query(api.onboarding.getForwardingFilterStepState, {}),
		);

		expect(result.gmailVerification?.status).toBe("link");
		expect(result.gmailVerification?.confirmationUrl).toBe(
			"https://mail-settings.google.com/mail/vf-%5BANGjdJ-persisted%5D-token",
		);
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

describe("getMobileOnboardingState step machine", () => {
	const seedBareUser = async (t: ReturnType<typeof convexTest>, now: number) =>
		t.run(async (ctx) =>
			ctx.db.insert("users", {
				name: "New User",
				tokenIdentifier: `test|bare-${now}`,
				createdAt: now,
				updatedAt: now,
			}),
		);

	const seedHouseholdForUser = async (
		t: ReturnType<typeof convexTest>,
		userId: Id<"users">,
		now: number,
		options: { createdBy?: Id<"users"> } = {},
	) =>
		t.run(async (ctx) => {
			const householdId = await ctx.db.insert("households", {
				name: "Oak House",
				timezone: "Asia/Singapore",
				createdBy: options.createdBy ?? userId,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.insert("householdMembers", {
				householdId,
				userId,
				role: options.createdBy ? "member" : "owner",
				status: "active",
				createdAt: now,
				joinedAt: now,
			});
			await ctx.db.insert("sources", {
				householdId,
				kind: "forwardingEmail",
				status: "active",
				forwardingAddress: "oak-house@inbox.solenne.life",
				connectionEmail: "oak-house@inbox.solenne.life",
				createdAt: now,
				updatedAt: now,
			});
			return householdId;
		});

	test("enrollMobileOnboardingV2 latches only brand-new users and is idempotent", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const brandNewUserId = await seedBareUser(t, now);
		const introSeenUserId = await t.run(async (ctx) =>
			ctx.db.insert("users", {
				name: "Intro Seen",
				tokenIdentifier: `test|intro-seen-${now}`,
				mobileIntroSeenAt: now,
				createdAt: now,
				updatedAt: now,
			}),
		);
		const memberUserId = await seedBareUser(t, now + 1);
		await seedHouseholdForUser(t, memberUserId, now + 1);

		const brandNewUser = t.withIdentity(asUserIdentity(brandNewUserId));
		await brandNewUser.mutation(api.users.enrollMobileOnboardingV2, {});
		await brandNewUser.mutation(api.users.enrollMobileOnboardingV2, {});
		await t
			.withIdentity(asUserIdentity(introSeenUserId))
			.mutation(api.users.enrollMobileOnboardingV2, {});
		await t
			.withIdentity(asUserIdentity(memberUserId))
			.mutation(api.users.enrollMobileOnboardingV2, {});

		await t.run(async (ctx) => {
			expect((await ctx.db.get(brandNewUserId))?.mobileOnboardingCohort).toBe(
				"v2",
			);
			expect(
				(await ctx.db.get(introSeenUserId))?.mobileOnboardingCohort,
			).toBeUndefined();
			expect(
				(await ctx.db.get(memberUserId))?.mobileOnboardingCohort,
			).toBeUndefined();
		});
	});

	test("returns v2 household state without intro for a user with no household", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const userId = await seedBareUser(t, now);
		await t.run(async (ctx) => {
			await ctx.db.patch(userId, { mobileOnboardingCohort: "v2" });
		});

		expect(
			await t
				.withIdentity(asUserIdentity(userId))
				.query(api.onboarding.getMobileOnboardingState, {}),
		).toMatchObject({
			step: "household",
			suggestedName: "New User",
			cohort: "v2",
		});
	});

	test("returns v2 forwarding state for a creator with forwarding pending", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const userId = await seedBareUser(t, now);
		await t.run(async (ctx) => {
			await ctx.db.patch(userId, { mobileOnboardingCohort: "v2" });
		});
		await seedHouseholdForUser(t, userId, now);

		expect(
			await t
				.withIdentity(asUserIdentity(userId))
				.query(api.onboarding.getMobileOnboardingState, {}),
		).toMatchObject({ step: "forwarding", cohort: "v2" });
	});

	test("v2 skips notifications and the enforced paywall after forwarding", async () => {
		vi.stubEnv("ENFORCE_BILLING", "true");
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const userId = await seedBareUser(t, now);
		const asUser = t.withIdentity(asUserIdentity(userId));
		await t.run(async (ctx) => {
			await ctx.db.patch(userId, { mobileOnboardingCohort: "v2" });
		});
		await seedHouseholdForUser(t, userId, now);
		await asUser.mutation(api.onboarding.completeForwardingFilterStep, {
			outcome: "confirmed",
		});

		await t.run(async (ctx) => {
			expect((await ctx.db.get(userId))?.mobilePushPromptedAt).toBeUndefined();
		});
		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("complete");
	});

	test("keeps a cohort-less user on the legacy intro step", async () => {
		const t = convexTest(schema, modules);
		const userId = await seedBareUser(t, 1_712_300_000_000);

		expect(
			(
				await t
					.withIdentity(asUserIdentity(userId))
					.query(api.onboarding.getMobileOnboardingState, {})
			).step,
		).toBe("intro");
	});

	test("walks a creator through intro -> household -> forwarding -> notifications -> complete", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const userId = await seedBareUser(t, now);
		const asUser = t.withIdentity(asUserIdentity(userId));

		// 1. Intro is first for every mobile user.
		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("intro");

		// 2. After the intro, a user with no household lands on household.
		await asUser.mutation(api.users.markMobileIntroSeen, {});
		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("household");

		// 3. A creator with pending forwarding runs forwarding setup.
		await seedHouseholdForUser(t, userId, now);
		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("forwarding");

		// 4. Completing forwarding advances to notifications (after a household
		//    exists, so enabling push works).
		await asUser.mutation(api.onboarding.completeForwardingFilterStep, {
			outcome: "confirmed",
		});
		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("notifications");

		// 5. Recording the push prompt finishes onboarding.
		await asUser.mutation(api.notifications.markPushPermissionPrompted, {});
		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("complete");
	});

	test("skips forwarding for a joiner: intro -> household -> notifications -> complete", async () => {
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const ownerId = await seedBareUser(t, now);
		const joinerId = await t.run(async (ctx) =>
			ctx.db.insert("users", {
				name: "Joiner",
				tokenIdentifier: `test|joiner-${now}`,
				mobileIntroSeenAt: now,
				createdAt: now,
				updatedAt: now,
			}),
		);
		const asJoiner = t.withIdentity(asUserIdentity(joinerId));

		// Joiner belongs to a household created by someone else: forwarding is
		// only the creator's job, so the joiner goes straight to notifications.
		await seedHouseholdForUser(t, joinerId, now, { createdBy: ownerId });
		expect(
			(await asJoiner.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("notifications");

		await asJoiner.mutation(api.notifications.markPushPermissionPrompted, {});
		expect(
			(await asJoiner.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("complete");
	});

	// Drives a fresh creator all the way to the post-notifications state, where the
	// paywall step is decided.
	const seedCreatorThroughNotifications = async (
		t: ReturnType<typeof convexTest>,
		now: number,
	) => {
		const userId = await seedBareUser(t, now);
		const asUser = t.withIdentity(asUserIdentity(userId));
		await asUser.mutation(api.users.markMobileIntroSeen, {});
		const householdId = await seedHouseholdForUser(t, userId, now);
		await asUser.mutation(api.onboarding.completeForwardingFilterStep, {
			outcome: "confirmed",
		});
		await asUser.mutation(api.notifications.markPushPermissionPrompted, {});
		return { userId, householdId, asUser };
	};

	test("shows the trial paywall to a non-entitled owner under enforcement, then completes once seen", async () => {
		vi.stubEnv("ENFORCE_BILLING", "true");
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const { householdId, asUser } = await seedCreatorThroughNotifications(
			t,
			now,
		);

		const paywallState = await asUser.query(
			api.onboarding.getMobileOnboardingState,
			{},
		);
		expect(paywallState.step).toBe("paywall");
		expect(paywallState).toMatchObject({ householdId });

		// Skipping ("Maybe later") or purchasing records the paywall as seen, which
		// drops the owner into the read-only app.
		await asUser.mutation(api.users.markOnboardingPaywallSeen, {});
		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("complete");
	});

	test("mobileOnboardingCompletedAt latch short-circuits the paywall step", async () => {
		// The durable guard: once the flow has resolved to "complete" once (the
		// route gate calls markMobileOnboardingComplete), billing is never consulted
		// for the paywall step again. Here the owner is in the exact state that
		// would otherwise show the paywall (enforced, not entitled, never
		// subscribed), yet the latch keeps them at "complete" — so a later lapse
		// can't resurrect onboarding regardless of how the billing row mutates.
		vi.stubEnv("ENFORCE_BILLING", "true");
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const { asUser } = await seedCreatorThroughNotifications(t, now);

		// Sanity: without the latch this owner sees the paywall.
		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("paywall");

		await asUser.mutation(api.users.markMobileOnboardingComplete, {});

		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("complete");
	});

	test("does not pull a lapsed owner back into the onboarding paywall", async () => {
		// Regression: the paywall step must be first-run only. A lapsed owner whose
		// trial ended / subscription was canceled (status "canceled"/"expired",
		// entitlement inactive) must finish at "complete" and rely on the in-app
		// read-only banner + Billing Settings to resubscribe — not get thrown back
		// into onboarding. Gating on status === "none" (never subscribed) is what
		// prevents the reversible billing state from resurrecting this step.
		vi.stubEnv("ENFORCE_BILLING", "true");
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const { householdId, asUser } = await seedCreatorThroughNotifications(
			t,
			now,
		);

		await t.run(async (ctx) => {
			await ctx.db.insert("householdBillingAccess", {
				householdId,
				plan: "household",
				status: "canceled",
				source: "revenuecat",
				entitlementActive: false,
				currentPeriodEnd: now - 60_000,
				lastSyncedAt: now,
				lastKnownGoodActive: false,
				lastKnownGoodAt: now,
			});
		});

		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("complete");
	});

	test("never shows the paywall while billing enforcement is dark", async () => {
		// No ENFORCE_BILLING stub: enforcement is off, so the owner finishes at
		// "complete" without ever seeing the paywall.
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const { asUser } = await seedCreatorThroughNotifications(t, now);
		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("complete");
	});

	test("skips the paywall for an entitled (comped) owner under enforcement", async () => {
		vi.stubEnv("ENFORCE_BILLING", "true");
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const { householdId, asUser } = await seedCreatorThroughNotifications(
			t,
			now,
		);

		await t.mutation(internal.billing.grantComp, {
			householdId,
			reason: "test",
		});

		expect(
			(await asUser.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("complete");
	});

	test("skips the paywall for a joiner under enforcement", async () => {
		vi.stubEnv("ENFORCE_BILLING", "true");
		const t = convexTest(schema, modules);
		const now = 1_712_300_000_000;
		const ownerId = await seedBareUser(t, now);
		const joinerId = await t.run(async (ctx) =>
			ctx.db.insert("users", {
				name: "Joiner",
				tokenIdentifier: `test|joiner-enforced-${now}`,
				mobileIntroSeenAt: now,
				createdAt: now,
				updatedAt: now,
			}),
		);
		const asJoiner = t.withIdentity(asUserIdentity(joinerId));
		await seedHouseholdForUser(t, joinerId, now, { createdBy: ownerId });
		await asJoiner.mutation(api.notifications.markPushPermissionPrompted, {});

		expect(
			(await asJoiner.query(api.onboarding.getMobileOnboardingState, {})).step,
		).toBe("complete");
	});
});
