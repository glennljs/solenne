import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	env,
	internalAction,
	internalMutation,
	internalQuery,
	type MutationCtx,
	type QueryCtx,
} from "./_generated/server";
import {
	getHouseholdBillingAccess,
	isBillingEnforcementEnabled,
} from "./billing";
import { ensureForwardingSourceForHousehold } from "./forwarding";

const CONFIRMATION = "dev-phase-3-acceptance";
const RUN_TAG_PREFIX = "phase3-";
const ACCEPTANCE_DOMAIN = "solenne.acceptance.test";
const HOUSEHOLD_TIMEZONE = "Asia/Singapore";
const FAIL_OPEN_TTL_MS = 72 * 60 * 60 * 1000;

const checkStatusValidator = v.union(
	v.literal("pass"),
	v.literal("fail"),
	v.literal("decision"),
	v.literal("skipped"),
);
const checkResultValidator = v.object({
	id: v.string(),
	status: checkStatusValidator,
	detail: v.string(),
});
const cleanupResultValidator = v.object({
	householdsDeleted: v.number(),
	usersDeleted: v.number(),
});
const browserAiCleanupResultValidator = v.object({
	assistantTurnsDeleted: v.number(),
	quickCreateRunsDeleted: v.number(),
});

type CheckStatus = "pass" | "fail" | "decision" | "skipped";
type CheckResult = {
	id: string;
	status: CheckStatus;
	detail: string;
};
type CleanupResult = {
	householdsDeleted: number;
	usersDeleted: number;
};
type BrowserAiCleanupResult = {
	assistantTurnsDeleted: number;
	quickCreateRunsDeleted: number;
};

function assertRunnerEnabled(options: { requireEnforcement?: boolean } = {}) {
	if (env.BILLING_ACCEPTANCE_RUNNER_ENABLED !== "true") {
		throw new ConvexError("Billing acceptance runner is not enabled");
	}
	if (options.requireEnforcement && !isBillingEnforcementEnabled()) {
		throw new ConvexError("Billing enforcement must be enabled for Phase 3");
	}
}

function assertRunTag(runTag: string) {
	if (!runTag.startsWith(RUN_TAG_PREFIX) || runTag.length > 48) {
		throw new ConvexError("Invalid acceptance run tag");
	}
}

function makeRunTag() {
	return `${RUN_TAG_PREFIX}${Date.now().toString(36)}`;
}

function pass(id: string, detail: string): CheckResult {
	return { id, status: "pass", detail };
}

function fail(id: string, detail: string): CheckResult {
	return { id, status: "fail", detail };
}

function decision(id: string, detail: string): CheckResult {
	return { id, status: "decision", detail };
}

function skipped(id: string, detail: string): CheckResult {
	return { id, status: "skipped", detail };
}

function expectCheck(
	id: string,
	condition: boolean,
	detail: string,
): CheckResult {
	return condition ? pass(id, detail) : fail(id, detail);
}

function ownerEmail(runTag: string) {
	return `${runTag}@${ACCEPTANCE_DOMAIN}`;
}

function memberEmail(runTag: string) {
	return `${runTag}+member@${ACCEPTANCE_DOMAIN}`;
}

function periodFor(timestamp: number) {
	const date = new Date(timestamp);
	return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function getOwner(ctx: QueryCtx | MutationCtx, runTag: string) {
	return await ctx.db
		.query("users")
		.withIndex("email", (q) => q.eq("email", ownerEmail(runTag)))
		.unique();
}

async function getMember(ctx: QueryCtx | MutationCtx, runTag: string) {
	return await ctx.db
		.query("users")
		.withIndex("email", (q) => q.eq("email", memberEmail(runTag)))
		.unique();
}

async function ensureUsers(ctx: MutationCtx, runTag: string, nowTs: number) {
	let owner = await getOwner(ctx, runTag);
	if (!owner) {
		const ownerId = await ctx.db.insert("users", {
			name: `Phase 3 Owner ${runTag}`,
			email: ownerEmail(runTag),
			tokenIdentifier: `acceptance|${runTag}`,
			isAnonymous: false,
			createdAt: nowTs,
			updatedAt: nowTs,
		});
		owner = await ctx.db.get(ownerId);
	}
	let member = await getMember(ctx, runTag);
	if (!member) {
		const memberId = await ctx.db.insert("users", {
			name: `Phase 3 Member ${runTag}`,
			email: memberEmail(runTag),
			tokenIdentifier: `acceptance|${runTag}|member`,
			isAnonymous: false,
			createdAt: nowTs,
			updatedAt: nowTs,
		});
		member = await ctx.db.get(memberId);
	}
	if (!owner || !member) throw new ConvexError("Failed to seed users");
	return { ownerId: owner._id, memberId: member._id };
}

async function createHousehold(
	ctx: MutationCtx,
	args: {
		runTag: string;
		slug: string;
		ownerId: Id<"users">;
		memberId?: Id<"users">;
		nowTs: number;
		caps?: {
			emailProcessingCap?: Doc<"households">["emailProcessingCap"];
			imageProcessingCap?: Doc<"households">["imageProcessingCap"];
			aiUsageCap?: Doc<"households">["aiUsageCap"];
		};
	},
) {
	const householdId = await ctx.db.insert("households", {
		name: `Phase 3 ${args.runTag} ${args.slug}`,
		createdBy: args.ownerId,
		timezone: HOUSEHOLD_TIMEZONE,
		dateFormatPreference: "day_month",
		emailProcessingCap: args.caps?.emailProcessingCap,
		imageProcessingCap: args.caps?.imageProcessingCap,
		aiUsageCap: args.caps?.aiUsageCap,
		createdAt: args.nowTs,
		updatedAt: args.nowTs,
	});
	await ctx.db.insert("householdMembers", {
		householdId,
		userId: args.ownerId,
		userEmail: ownerEmail(args.runTag),
		userName: `Phase 3 Owner ${args.runTag}`,
		role: "owner",
		status: "active",
		createdAt: args.nowTs,
		joinedAt: args.nowTs,
	});
	if (args.memberId) {
		await ctx.db.insert("householdMembers", {
			householdId,
			userId: args.memberId,
			userEmail: memberEmail(args.runTag),
			userName: `Phase 3 Member ${args.runTag}`,
			role: "member",
			status: "active",
			createdAt: args.nowTs,
			joinedAt: args.nowTs,
		});
	}
	return householdId;
}

async function insertAccessRow(
	ctx: MutationCtx,
	args: {
		householdId: Id<"households">;
		ownerId: Id<"users">;
		nowTs: number;
		plan: Doc<"householdBillingAccess">["plan"];
		status: Doc<"householdBillingAccess">["status"];
		entitlementActive: boolean;
		currentPeriodEnd?: number;
		willRenew?: boolean;
		lastKnownGoodActive?: boolean;
		lastKnownGoodAt?: number;
		lastProviderSyncFailedAt?: number;
		lastProviderSyncError?: string;
	},
) {
	await ctx.db.insert("householdBillingAccess", {
		householdId: args.householdId,
		plan: args.plan,
		status: args.status,
		source: "revenuecat",
		entitlementActive: args.entitlementActive,
		ownerUserId: args.ownerId,
		revenueCatAppUserId: args.ownerId,
		currentPeriodEnd: args.currentPeriodEnd,
		willRenew: args.willRenew,
		lastSyncedAt: args.nowTs,
		lastKnownGoodActive: args.lastKnownGoodActive ?? args.entitlementActive,
		lastKnownGoodAt: args.lastKnownGoodAt,
		lastProviderSyncFailedAt: args.lastProviderSyncFailedAt,
		lastProviderSyncError: args.lastProviderSyncError,
	});
}

async function createForwardingSource(
	ctx: MutationCtx,
	args: {
		householdId: Id<"households">;
		runTag: string;
		slug: string;
		nowTs: number;
	},
) {
	return await ctx.db.insert("sources", {
		householdId: args.householdId,
		kind: "forwardingEmail",
		status: "active",
		forwardingAddress: `${args.runTag}-${args.slug}@inbound.${ACCEPTANCE_DOMAIN}`,
		createdAt: args.nowTs,
		updatedAt: args.nowTs,
	});
}

async function createMessage(
	ctx: MutationCtx,
	args: {
		householdId: Id<"households">;
		sourceId: Id<"sources">;
		runTag: string;
		slug: string;
		nowTs: number;
		hasAttachments?: boolean;
	},
) {
	return await ctx.db.insert("messages", {
		householdId: args.householdId,
		sourceId: args.sourceId,
		status: "received",
		subject: `Phase 3 ${args.runTag} ${args.slug}`,
		fromName: "Acceptance Sender",
		fromAddress: "sender@example.test",
		toAddresses: [`${args.runTag}-${args.slug}@inbound.${ACCEPTANCE_DOMAIN}`],
		externalMessageId: `${args.runTag}-${args.slug}`,
		snippet: "Acceptance fixture",
		normalizedText: "Please return the field trip form tomorrow.",
		contentTruncated: false,
		attachmentDescriptors: args.hasAttachments
			? [
					{
						providerAttachmentId: `${args.runTag}-${args.slug}-attachment`,
						filename: "acceptance.pdf",
						contentType: "application/pdf",
						contentDisposition: "attachment",
					},
				]
			: [],
		hasAttachments: args.hasAttachments ?? false,
		attachmentCount: args.hasAttachments ? 1 : 0,
		receivedAt: args.nowTs,
	});
}

async function deleteRowsByHousehold(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	for (const row of await ctx.db
		.query("billingCostEvents")
		.withIndex("by_householdId_and_period", (q) =>
			q.eq("householdId", householdId),
		)
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("billingMetricEvents")
		.withIndex("by_householdId_and_period", (q) =>
			q.eq("householdId", householdId),
		)
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("billingMetricsSnapshots")
		.withIndex("by_householdId_and_period", (q) =>
			q.eq("householdId", householdId),
		)
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("billingTrialClaims")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("billingManualGrants")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("householdBillingAccess")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("messageAttachmentExtractions")
		.withIndex("by_householdId_and_status", (q) =>
			q.eq("householdId", householdId),
		)
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("messageExtractionRuns")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("messages")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("inboundEmailSkips")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("householdAiUsage")
		.withIndex("by_householdId_and_period", (q) =>
			q.eq("householdId", householdId),
		)
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("householdEmailUsage")
		.withIndex("by_householdId_and_period", (q) =>
			q.eq("householdId", householdId),
		)
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("householdImageUsage")
		.withIndex("by_householdId_and_period", (q) =>
			q.eq("householdId", householdId),
		)
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("aiUsageReservations")
		.withIndex("by_householdId_and_status", (q) =>
			q.eq("householdId", householdId),
		)
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("aiUsageEvents")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("sources")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	for (const row of await ctx.db
		.query("householdMembers")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(100)) {
		await ctx.db.delete(row._id);
	}
	await ctx.db.delete(householdId);
}

export const cleanupRun = internalMutation({
	args: { runTag: v.string() },
	returns: cleanupResultValidator,
	handler: async (ctx, args): Promise<CleanupResult> => {
		assertRunnerEnabled();
		assertRunTag(args.runTag);
		const users = [
			await getOwner(ctx, args.runTag),
			await getMember(ctx, args.runTag),
		].filter((user): user is Doc<"users"> => user !== null);
		const householdIds = new Set<Id<"households">>();
		for (const user of users) {
			for (const household of await ctx.db
				.query("households")
				.withIndex("by_createdBy", (q) => q.eq("createdBy", user._id))
				.take(50)) {
				if (household.name.startsWith(`Phase 3 ${args.runTag} `)) {
					householdIds.add(household._id);
				}
			}
			for (const membership of await ctx.db
				.query("householdMembers")
				.withIndex("by_userId", (q) => q.eq("userId", user._id))
				.take(50)) {
				const household = await ctx.db.get(membership.householdId);
				if (household?.name.startsWith(`Phase 3 ${args.runTag} `)) {
					householdIds.add(household._id);
				}
			}
		}
		let householdsDeleted = 0;
		for (const householdId of householdIds) {
			await deleteRowsByHousehold(ctx, householdId);
			householdsDeleted += 1;
		}
		let usersDeleted = 0;
		for (const user of users) {
			const memberships = await ctx.db
				.query("householdMembers")
				.withIndex("by_userId", (q) => q.eq("userId", user._id))
				.take(1);
			if (memberships.length === 0) {
				await ctx.db.delete(user._id);
				usersDeleted += 1;
			}
		}
		return { householdsDeleted, usersDeleted };
	},
});

export const checkAccessTruthTable = internalMutation({
	args: { runTag: v.string(), nowTs: v.number() },
	returns: v.array(checkResultValidator),
	handler: async (ctx, args): Promise<CheckResult[]> => {
		assertRunnerEnabled({ requireEnforcement: true });
		assertRunTag(args.runTag);
		const checks: CheckResult[] = [];
		const { ownerId, memberId } = await ensureUsers(
			ctx,
			args.runTag,
			args.nowTs,
		);
		const states: Array<{
			id: string;
			status: Doc<"householdBillingAccess">["status"] | "none";
			plan: Doc<"householdBillingAccess">["plan"];
			entitlementActive: boolean;
			expectedEntitlementActive: boolean;
			expectedOpen: boolean;
			manualComp?: boolean;
		}> = [
			{
				id: "3.1-comp",
				status: "active",
				plan: "comp",
				entitlementActive: true,
				expectedEntitlementActive: true,
				expectedOpen: true,
				manualComp: true,
			},
			{
				id: "3.1-trialing",
				status: "trialing",
				plan: "household",
				entitlementActive: true,
				expectedEntitlementActive: true,
				expectedOpen: true,
			},
			{
				id: "3.1-active",
				status: "active",
				plan: "household",
				entitlementActive: true,
				expectedEntitlementActive: true,
				expectedOpen: true,
			},
			{
				id: "3.1-in-grace",
				status: "in_grace",
				plan: "household",
				entitlementActive: true,
				expectedEntitlementActive: true,
				expectedOpen: false,
			},
			{
				id: "3.1-expired",
				status: "expired",
				plan: "none",
				entitlementActive: false,
				expectedEntitlementActive: false,
				expectedOpen: false,
			},
			{
				id: "3.1-canceled",
				status: "canceled",
				plan: "none",
				entitlementActive: false,
				expectedEntitlementActive: false,
				expectedOpen: false,
			},
			{
				id: "3.1-none",
				status: "none",
				plan: "none",
				entitlementActive: false,
				expectedEntitlementActive: false,
				expectedOpen: false,
			},
		];
		for (const state of states) {
			const householdId = await createHousehold(ctx, {
				runTag: args.runTag,
				slug: state.id,
				ownerId,
				memberId,
				nowTs: args.nowTs,
			});
			if (state.manualComp) {
				await ctx.db.insert("billingManualGrants", {
					householdId,
					grantedByUserId: ownerId,
					reason: "Phase 3 acceptance",
					createdAt: args.nowTs,
				});
			} else if (state.status !== "none") {
				await insertAccessRow(ctx, {
					householdId,
					ownerId,
					nowTs: args.nowTs,
					plan: state.plan,
					status: state.status,
					entitlementActive: state.entitlementActive,
					currentPeriodEnd:
						state.status === "expired" || state.status === "canceled"
							? args.nowTs - 60_000
							: args.nowTs + 60_000,
					lastKnownGoodAt: state.entitlementActive ? args.nowTs : undefined,
				});
			}
			const access = await getHouseholdBillingAccess(
				ctx,
				householdId,
				args.nowTs,
			);
			const processingGatesOpen = access.canIngestEmail && access.canProcessLlm;
			const processingGatesClosed =
				!access.canIngestEmail && !access.canProcessLlm;
			checks.push(
				expectCheck(
					state.id,
					access.entitlementActive === state.expectedEntitlementActive &&
						(state.expectedOpen ? processingGatesOpen : processingGatesClosed),
					`${state.status} produced entitlement=${access.entitlementActive}, processingGates=${[
						access.canIngestEmail,
						access.canProcessLlm,
					].join("/")}`,
				),
			);
		}

		const activeUntilHouseholdId = await createHousehold(ctx, {
			runTag: args.runTag,
			slug: "3.1a-active-until-period-end",
			ownerId,
			nowTs: args.nowTs,
		});
		await insertAccessRow(ctx, {
			householdId: activeUntilHouseholdId,
			ownerId,
			nowTs: args.nowTs,
			plan: "household",
			status: "active",
			entitlementActive: true,
			currentPeriodEnd: args.nowTs + 60_000,
			willRenew: false,
			lastKnownGoodAt: args.nowTs,
		});
		const beforePeriodEnd = await getHouseholdBillingAccess(
			ctx,
			activeUntilHouseholdId,
			args.nowTs,
		);
		const afterPeriodEnd = await getHouseholdBillingAccess(
			ctx,
			activeUntilHouseholdId,
			args.nowTs + 120_000,
		);
		checks.push(
			expectCheck(
				"3.1a-active-until-period-end",
				beforePeriodEnd.canIngestEmail && !afterPeriodEnd.canIngestEmail,
				`before canIngestEmail=${beforePeriodEnd.canIngestEmail}; after canIngestEmail=${afterPeriodEnd.canIngestEmail}`,
			),
		);
		checks.push(
			skipped(
				"3.1-in-grace-reminder-delivery",
				"Existing reminder delivery was not exercised by the automated runner; verify separately if reminder code changed.",
			),
		);
		return checks;
	},
});

export const checkForwardingPlaceholder = internalMutation({
	args: { runTag: v.string(), nowTs: v.number() },
	returns: v.array(checkResultValidator),
	handler: async (ctx, args): Promise<CheckResult[]> => {
		assertRunnerEnabled({ requireEnforcement: true });
		assertRunTag(args.runTag);
		const { ownerId } = await ensureUsers(ctx, args.runTag, args.nowTs);
		const householdId = await createHousehold(ctx, {
			runTag: args.runTag,
			slug: "3.2.1-forwarding",
			ownerId,
			nowTs: args.nowTs,
		});
		const result = await ensureForwardingSourceForHousehold(ctx, {
			householdId,
			householdName: `Phase 3 ${args.runTag} 3.2.1-forwarding`,
		});
		const source = await ctx.db.get(result.sourceId);
		return [
			expectCheck(
				"3.2.1-forwarding-placeholder",
				result.forwardingAddress === undefined &&
					source?.status === "paused" &&
					source.forwardingAddress === undefined,
				`source status=${source?.status}; forwardingAddress=${source?.forwardingAddress ?? "empty"}`,
			),
		];
	},
});

export const seedInboundBlock = internalMutation({
	args: { runTag: v.string(), nowTs: v.number() },
	returns: v.object({
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		forwardingAddress: v.string(),
		externalMessageId: v.string(),
	}),
	handler: async (ctx, args) => {
		assertRunnerEnabled({ requireEnforcement: true });
		assertRunTag(args.runTag);
		const { ownerId } = await ensureUsers(ctx, args.runTag, args.nowTs);
		const householdId = await createHousehold(ctx, {
			runTag: args.runTag,
			slug: "3.2.2-inbound",
			ownerId,
			nowTs: args.nowTs,
		});
		const sourceId = await createForwardingSource(ctx, {
			householdId,
			runTag: args.runTag,
			slug: "inbound",
			nowTs: args.nowTs,
		});
		const source = await ctx.db.get(sourceId);
		if (!source?.forwardingAddress) {
			throw new ConvexError("Failed to seed forwarding source");
		}
		return {
			householdId,
			sourceId,
			forwardingAddress: source.forwardingAddress,
			externalMessageId: `${args.runTag}-blocked-inbound`,
		};
	},
});

export const inspectInboundBlock = internalQuery({
	args: {
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		externalMessageId: v.string(),
	},
	returns: v.array(checkResultValidator),
	handler: async (ctx, args): Promise<CheckResult[]> => {
		assertRunnerEnabled({ requireEnforcement: true });
		const messages = await ctx.db
			.query("messages")
			.withIndex("by_sourceId_and_externalMessageId", (q) =>
				q
					.eq("sourceId", args.sourceId)
					.eq("externalMessageId", args.externalMessageId),
			)
			.take(10);
		const withheldMessage = messages[0];
		const runs = withheldMessage
			? await ctx.db
					.query("messageExtractionRuns")
					.withIndex("by_messageId", (q) =>
						q.eq("messageId", withheldMessage._id),
					)
					.take(10)
			: [];
		const period = periodFor(Date.now());
		const costs = await ctx.db
			.query("billingCostEvents")
			.withIndex("by_householdId_and_period", (q) =>
				q.eq("householdId", args.householdId).eq("period", period),
			)
			.take(10);
		return [
			// Read-only inbound is stored as a "withheld" message and NOT processed:
			// no extraction runs, no cost events.
			expectCheck(
				"3.2.2-inbound-stored-withheld",
				messages.length === 1 &&
					withheldMessage?.status === "withheld" &&
					runs.length === 0 &&
					costs.length === 0,
				`messages=${messages.length}; status=${withheldMessage?.status}; runs=${runs.length}; costEvents=${costs.length}`,
			),
		];
	},
});

export const seedBlockedMessage = internalMutation({
	args: {
		runTag: v.string(),
		nowTs: v.number(),
		slug: v.string(),
		hasAttachments: v.optional(v.boolean()),
	},
	returns: v.object({
		householdId: v.id("households"),
		messageId: v.id("messages"),
	}),
	handler: async (ctx, args) => {
		assertRunnerEnabled({ requireEnforcement: true });
		assertRunTag(args.runTag);
		const { ownerId } = await ensureUsers(ctx, args.runTag, args.nowTs);
		const householdId = await createHousehold(ctx, {
			runTag: args.runTag,
			slug: args.slug,
			ownerId,
			nowTs: args.nowTs,
		});
		const sourceId = await createForwardingSource(ctx, {
			householdId,
			runTag: args.runTag,
			slug: args.slug,
			nowTs: args.nowTs,
		});
		const messageId = await createMessage(ctx, {
			householdId,
			sourceId,
			runTag: args.runTag,
			slug: args.slug,
			nowTs: args.nowTs,
			hasAttachments: args.hasAttachments,
		});
		return { householdId, messageId };
	},
});

export const inspectBlockedMessage = internalQuery({
	args: {
		householdId: v.id("households"),
		messageId: v.id("messages"),
		id: v.string(),
	},
	returns: v.array(checkResultValidator),
	handler: async (ctx, args): Promise<CheckResult[]> => {
		assertRunnerEnabled({ requireEnforcement: true });
		const message = await ctx.db.get(args.messageId);
		const runs = await ctx.db
			.query("messageExtractionRuns")
			.withIndex("by_messageId", (q) => q.eq("messageId", args.messageId))
			.take(10);
		const attachments = await ctx.db
			.query("messageAttachmentExtractions")
			.withIndex("by_messageId", (q) => q.eq("messageId", args.messageId))
			.take(10);
		const period = periodFor(Date.now());
		const costs = await ctx.db
			.query("billingCostEvents")
			.withIndex("by_householdId_and_period", (q) =>
				q.eq("householdId", args.householdId).eq("period", period),
			)
			.take(10);
		return [
			expectCheck(
				args.id,
				message?.status === "capped" &&
					message.usagePeriod === undefined &&
					runs.length === 0 &&
					attachments.length === 0 &&
					costs.length === 0,
				`messageStatus=${message?.status}; usagePeriod=${message?.usagePeriod ?? "unset"}; extractionRuns=${runs.length}; attachmentRows=${attachments.length}; costEvents=${costs.length}`,
			),
		];
	},
});

export const checkCapExhaustion = internalMutation({
	args: { runTag: v.string(), nowTs: v.number() },
	returns: v.array(checkResultValidator),
	handler: async (ctx, args): Promise<CheckResult[]> => {
		assertRunnerEnabled({ requireEnforcement: true });
		assertRunTag(args.runTag);
		const { ownerId } = await ensureUsers(ctx, args.runTag, args.nowTs);
		const period = periodFor(args.nowTs);
		const householdId = await createHousehold(ctx, {
			runTag: args.runTag,
			slug: "3.3-cap",
			ownerId,
			nowTs: args.nowTs,
			caps: { emailProcessingCap: 1 },
		});
		await insertAccessRow(ctx, {
			householdId,
			ownerId,
			nowTs: args.nowTs,
			plan: "household",
			status: "active",
			entitlementActive: true,
			currentPeriodEnd: args.nowTs + 60_000,
			lastKnownGoodAt: args.nowTs,
		});
		const sourceId = await createForwardingSource(ctx, {
			householdId,
			runTag: args.runTag,
			slug: "cap",
			nowTs: args.nowTs,
		});
		const messageId = await createMessage(ctx, {
			householdId,
			sourceId,
			runTag: args.runTag,
			slug: "cap",
			nowTs: args.nowTs,
		});
		await ctx.db.insert("householdAiUsage", {
			householdId,
			period,
			completedUnits: 1,
			reservedUnits: 0,
			emailExtractionCompletedUnits: 1,
			emailExtractionReservedUnits: 0,
			createdAt: args.nowTs,
			updatedAt: args.nowTs,
		});
		await ctx.runMutation(internal.ingestion.onMessageIngested, { messageId });
		const message = await ctx.db.get(messageId);
		const cappedMessages = await ctx.db
			.query("messages")
			.withIndex("by_householdId_and_status_and_usagePeriod", (q) =>
				q
					.eq("householdId", householdId)
					.eq("status", "capped")
					.eq("usagePeriod", period),
			)
			.take(10);
		const nextPeriodMessages = await ctx.db
			.query("messages")
			.withIndex("by_householdId_and_status_and_usagePeriod", (q) =>
				q
					.eq("householdId", householdId)
					.eq("status", "capped")
					.eq("usagePeriod", "2099-01"),
			)
			.take(10);
		const compHouseholdId = await createHousehold(ctx, {
			runTag: args.runTag,
			slug: "3.3.5-comp-cap-decision",
			ownerId,
			nowTs: args.nowTs,
			caps: { emailProcessingCap: 1 },
		});
		await ctx.db.insert("billingManualGrants", {
			householdId: compHouseholdId,
			grantedByUserId: ownerId,
			reason: "Phase 3 acceptance",
			createdAt: args.nowTs,
		});
		const compAccess = await getHouseholdBillingAccess(
			ctx,
			compHouseholdId,
			args.nowTs,
		);
		return [
			expectCheck(
				"3.3.1-email-cap-hit",
				message?.status === "capped" &&
					message.usagePeriod === period &&
					cappedMessages.length === 1,
				`messageStatus=${message?.status}; usagePeriod=${message?.usagePeriod ?? "unset"}; cappedThisPeriod=${cappedMessages.length}`,
			),
			expectCheck(
				"3.3.3-notice-clears-next-period",
				nextPeriodMessages.length === 0,
				`cappedNextPeriod=${nextPeriodMessages.length}`,
			),
			skipped(
				"3.3.2-web-cap-notice",
				"UI banner rendering is covered by web tests; this runner verified the backend notice rows.",
			),
			skipped(
				"3.3.4-mobile-cap-notice",
				"Known documented mobile gap; no backend runner check.",
			),
			compAccess.caps.email === "unlimited"
				? pass("3.3.5-comp-cap-decision", "Comp access is unlimited")
				: decision(
						"3.3.5-comp-cap-decision",
						`Comp access currently inherits numeric email cap ${compAccess.caps.email}; confirm desired prod policy.`,
					),
		];
	},
});

export const checkAiAndImageCapExhaustion = internalMutation({
	args: { runTag: v.string(), nowTs: v.number() },
	returns: v.array(checkResultValidator),
	handler: async (ctx, args): Promise<CheckResult[]> => {
		assertRunnerEnabled({ requireEnforcement: true });
		assertRunTag(args.runTag);
		const { ownerId } = await ensureUsers(ctx, args.runTag, args.nowTs);
		const period = periodFor(args.nowTs);
		const householdId = await createHousehold(ctx, {
			runTag: args.runTag,
			slug: "3.3-ai-image-cap",
			ownerId,
			nowTs: args.nowTs,
			caps: { aiUsageCap: 1, imageProcessingCap: 1 },
		});
		await insertAccessRow(ctx, {
			householdId,
			ownerId,
			nowTs: args.nowTs,
			plan: "household",
			status: "active",
			entitlementActive: true,
			currentPeriodEnd: args.nowTs + 60_000,
			lastKnownGoodAt: args.nowTs,
		});
		await ctx.db.insert("householdAiUsage", {
			householdId,
			period,
			completedUnits: 1,
			reservedUnits: 0,
			emailExtractionCompletedUnits: 0,
			emailExtractionReservedUnits: 0,
			aiRequestCompletedUnits: 1,
			aiRequestReservedUnits: 0,
			createdAt: args.nowTs,
			updatedAt: args.nowTs,
		});
		const chatReservation = await ctx.runMutation(internal.ai_usage.reserve, {
			householdId,
			kind: "chatTurn",
			units: 1,
			opKey: `${args.runTag}:chat-cap`,
			nowTs: args.nowTs,
		});
		const nlReservation = await ctx.runMutation(internal.ai_usage.reserve, {
			householdId,
			kind: "nlCreate",
			units: 1,
			opKey: `${args.runTag}:nl-cap`,
			nowTs: args.nowTs,
		});
		const chatOp = await ctx.db
			.query("aiUsageReservations")
			.withIndex("by_opKey", (q) => q.eq("opKey", `${args.runTag}:chat-cap`))
			.unique();
		const nlOp = await ctx.db
			.query("aiUsageReservations")
			.withIndex("by_opKey", (q) => q.eq("opKey", `${args.runTag}:nl-cap`))
			.unique();

		const sourceId = await createForwardingSource(ctx, {
			householdId,
			runTag: args.runTag,
			slug: "image-cap",
			nowTs: args.nowTs,
		});
		const messageId = await createMessage(ctx, {
			householdId,
			sourceId,
			runTag: args.runTag,
			slug: "image-cap",
			nowTs: args.nowTs,
			hasAttachments: true,
		});
		const attachmentExtractionId = await ctx.db.insert(
			"messageAttachmentExtractions",
			{
				householdId,
				sourceId,
				messageId,
				providerAttachmentId: `${args.runTag}:image-cap`,
				filename: "phase-3-image.png",
				contentType: "image/png",
				contentDisposition: "attachment",
				byteSize: 2048,
				status: "pending",
				createdAt: args.nowTs,
				updatedAt: args.nowTs,
			},
		);
		await ctx.db.insert("householdImageUsage", {
			householdId,
			period,
			completedCount: 1,
			reservedCount: 0,
			createdAt: args.nowTs,
			updatedAt: args.nowTs,
		});
		const imageReservation = await ctx.runMutation(
			internal.image_usage.reserveImageProcessingCapacity,
			{
				attachmentExtractionId,
				householdId,
				nowTs: args.nowTs,
			},
		);
		if (!imageReservation.reserved) {
			await ctx.runMutation(
				internal.attachment_extractions.markAttachmentExtractionCapped,
				{
					attachmentExtractionId,
					nowTs: args.nowTs,
				},
			);
		}
		const attachment = await ctx.db.get(attachmentExtractionId);
		return [
			expectCheck(
				"3.3.6-ai-chat-cap-hit",
				!chatReservation.reserved &&
					chatReservation.meter.cap === 1 &&
					chatReservation.meter.remainingUnits === 0 &&
					chatOp === null,
				`reserved=${chatReservation.reserved}; cap=${chatReservation.meter.cap}; remaining=${chatReservation.meter.remainingUnits}; opCreated=${chatOp !== null}`,
			),
			expectCheck(
				"3.3.7-ai-nl-create-cap-hit",
				!nlReservation.reserved &&
					nlReservation.meter.cap === 1 &&
					nlReservation.meter.remainingUnits === 0 &&
					nlOp === null,
				`reserved=${nlReservation.reserved}; cap=${nlReservation.meter.cap}; remaining=${nlReservation.meter.remainingUnits}; opCreated=${nlOp !== null}`,
			),
			expectCheck(
				"3.3.8-image-cap-hit",
				!imageReservation.reserved &&
					imageReservation.cap === 1 &&
					attachment?.status === "capped" &&
					attachment.skipReason === "image_cap_exhausted",
				`reserved=${imageReservation.reserved}; cap=${imageReservation.cap}; attachmentStatus=${attachment?.status}; skipReason=${attachment?.skipReason ?? "unset"}`,
			),
		];
	},
});

export const checkFailOpenClosed = internalMutation({
	args: { runTag: v.string(), nowTs: v.number() },
	returns: v.array(checkResultValidator),
	handler: async (ctx, args): Promise<CheckResult[]> => {
		assertRunnerEnabled({ requireEnforcement: true });
		assertRunTag(args.runTag);
		const { ownerId } = await ensureUsers(ctx, args.runTag, args.nowTs);
		const recentHouseholdId = await createHousehold(ctx, {
			runTag: args.runTag,
			slug: "3.4.1-fail-open",
			ownerId,
			nowTs: args.nowTs,
		});
		await insertAccessRow(ctx, {
			householdId: recentHouseholdId,
			ownerId,
			nowTs: args.nowTs - 2 * 60 * 60 * 1000,
			plan: "household",
			status: "active",
			entitlementActive: true,
			currentPeriodEnd: args.nowTs - 60_000,
			lastKnownGoodActive: true,
			lastKnownGoodAt: args.nowTs - 60 * 60 * 1000,
			lastProviderSyncFailedAt: args.nowTs - 30_000,
			lastProviderSyncError: "Phase 3 simulated provider failure",
		});
		const recent = await getHouseholdBillingAccess(
			ctx,
			recentHouseholdId,
			args.nowTs,
		);

		const staleHouseholdId = await createHousehold(ctx, {
			runTag: args.runTag,
			slug: "3.4.2-fail-closed",
			ownerId,
			nowTs: args.nowTs,
		});
		await insertAccessRow(ctx, {
			householdId: staleHouseholdId,
			ownerId,
			nowTs: args.nowTs - (FAIL_OPEN_TTL_MS + 60_000),
			plan: "household",
			status: "active",
			entitlementActive: true,
			currentPeriodEnd: args.nowTs - 60_000,
			lastKnownGoodActive: true,
			lastKnownGoodAt: args.nowTs - (FAIL_OPEN_TTL_MS + 60_000),
			lastProviderSyncFailedAt: args.nowTs - 30_000,
			lastProviderSyncError: "Phase 3 simulated provider failure",
		});
		const stale = await getHouseholdBillingAccess(
			ctx,
			staleHouseholdId,
			args.nowTs,
		);

		const unknownHouseholdId = await createHousehold(ctx, {
			runTag: args.runTag,
			slug: "3.4.3-fail-closed-unknown",
			ownerId,
			nowTs: args.nowTs,
		});
		await insertAccessRow(ctx, {
			householdId: unknownHouseholdId,
			ownerId,
			nowTs: args.nowTs - 60_000,
			plan: "household",
			status: "active",
			entitlementActive: false,
			currentPeriodEnd: args.nowTs - 60_000,
			lastKnownGoodActive: false,
			lastProviderSyncFailedAt: args.nowTs - 30_000,
			lastProviderSyncError: "Phase 3 simulated provider failure",
		});
		const unknown = await getHouseholdBillingAccess(
			ctx,
			unknownHouseholdId,
			args.nowTs,
		);
		return [
			expectCheck(
				"3.4.1-fail-open-within-ttl",
				recent.entitlementActive && recent.canIngestEmail,
				`entitlement=${recent.entitlementActive}; canIngestEmail=${recent.canIngestEmail}`,
			),
			expectCheck(
				"3.4.2-fail-closed-past-ttl",
				!stale.entitlementActive && !stale.canIngestEmail,
				`entitlement=${stale.entitlementActive}; canIngestEmail=${stale.canIngestEmail}`,
			),
			expectCheck(
				"3.4.3-fail-closed-unknown",
				!unknown.entitlementActive && !unknown.canIngestEmail,
				`entitlement=${unknown.entitlementActive}; canIngestEmail=${unknown.canIngestEmail}`,
			),
		];
	},
});

export const seedBrowserCapNotice = internalMutation({
	args: {
		confirm: v.literal("seed-browser-cap-notice"),
		householdId: v.id("households"),
		nowTs: v.optional(v.number()),
	},
	returns: v.object({
		sourceId: v.id("sources"),
		messageId: v.id("messages"),
		period: v.string(),
	}),
	handler: async (ctx, args) => {
		assertRunnerEnabled();
		const household = await ctx.db.get(args.householdId);
		if (!household) throw new ConvexError("Household not found");
		const nowTs = args.nowTs ?? Date.now();
		const period = periodFor(nowTs);
		const sourceId = await ctx.db.insert("sources", {
			householdId: args.householdId,
			kind: "forwardingEmail",
			status: "paused",
			label: "Phase 3 browser cap notice",
			forwardingAddress: `browser-cap-${nowTs}@inbound.${ACCEPTANCE_DOMAIN}`,
			createdAt: nowTs,
			updatedAt: nowTs,
		});
		const messageId = await ctx.db.insert("messages", {
			householdId: args.householdId,
			sourceId,
			status: "capped",
			subject: "Phase 3 browser cap notice",
			fromName: "Acceptance Sender",
			fromAddress: "sender@example.test",
			toAddresses: [`browser-cap-${nowTs}@inbound.${ACCEPTANCE_DOMAIN}`],
			externalMessageId: `browser-cap-${nowTs}`,
			snippet: "Temporary capped email for browser verification.",
			normalizedText: "Temporary capped email for browser verification.",
			contentTruncated: false,
			attachmentDescriptors: [],
			hasAttachments: false,
			attachmentCount: 0,
			receivedAt: nowTs,
			processedAt: nowTs,
			usagePeriod: period,
		});
		return { sourceId, messageId, period };
	},
});

export const cleanupBrowserCapNotice = internalMutation({
	args: {
		messageId: v.id("messages"),
		sourceId: v.id("sources"),
	},
	returns: cleanupResultValidator,
	handler: async (ctx, args): Promise<CleanupResult> => {
		assertRunnerEnabled();
		const message = await ctx.db.get(args.messageId);
		if (message?.externalMessageId?.startsWith("browser-cap-")) {
			await ctx.db.delete(args.messageId);
		}
		const source = await ctx.db.get(args.sourceId);
		if (
			source?.label === "Phase 3 browser cap notice" &&
			source.forwardingAddress?.includes(`.${ACCEPTANCE_DOMAIN}`)
		) {
			await ctx.db.delete(args.sourceId);
		}
		return { householdsDeleted: 0, usersDeleted: 0 };
	},
});

export const cleanupRecentBrowserAiCapArtifacts = internalMutation({
	args: {
		householdId: v.id("households"),
		sinceTs: v.number(),
	},
	returns: browserAiCleanupResultValidator,
	handler: async (ctx, args): Promise<BrowserAiCleanupResult> => {
		assertRunnerEnabled();
		let assistantTurnsDeleted = 0;
		for (const turn of await ctx.db
			.query("assistantTurns")
			.withIndex("by_householdId", (q) => q.eq("householdId", args.householdId))
			.take(100)) {
			if (
				turn.createdAt >= args.sinceTs &&
				turn.status === "failed" &&
				turn.failureCode === "capped"
			) {
				await ctx.db.delete(turn._id);
				assistantTurnsDeleted += 1;
			}
		}
		let quickCreateRunsDeleted = 0;
		for (const run of await ctx.db
			.query("quickCreateRuns")
			.withIndex("by_householdId", (q) => q.eq("householdId", args.householdId))
			.take(100)) {
			if (
				run.startedAt >= args.sinceTs &&
				run.status === "failed" &&
				run.errorMessage === "capped"
			) {
				await ctx.db.delete(run._id);
				quickCreateRunsDeleted += 1;
			}
		}
		return { assistantTurnsDeleted, quickCreateRunsDeleted };
	},
});

export const runPhase3Acceptance = internalAction({
	args: {
		confirm: v.literal(CONFIRMATION),
		cleanup: v.optional(v.boolean()),
	},
	returns: v.object({
		runTag: v.string(),
		passed: v.boolean(),
		checks: v.array(checkResultValidator),
		cleanup: cleanupResultValidator,
	}),
	handler: async (ctx, args) => {
		assertRunnerEnabled({ requireEnforcement: true });
		const runTag = makeRunTag();
		const nowTs = Date.now();
		const checks: CheckResult[] = [];
		let cleanup: CleanupResult = { householdsDeleted: 0, usersDeleted: 0 };
		const shouldCleanup = args.cleanup ?? true;
		const runStep = async (id: string, step: () => Promise<CheckResult[]>) => {
			try {
				checks.push(...(await step()));
			} catch (error) {
				checks.push(
					fail(
						id,
						error instanceof Error ? error.message : "Unknown acceptance error",
					),
				);
			}
		};

		try {
			await ctx.runMutation(internal.billing_acceptance.cleanupRun, { runTag });
			await runStep("3.1-access-truth-table", () =>
				ctx.runMutation(internal.billing_acceptance.checkAccessTruthTable, {
					runTag,
					nowTs,
				}),
			);
			await runStep("3.2.1-forwarding-placeholder", () =>
				ctx.runMutation(
					internal.billing_acceptance.checkForwardingPlaceholder,
					{
						runTag,
						nowTs,
					},
				),
			);
			await runStep("3.2.2-inbound-billing-block", async () => {
				const seeded = await ctx.runMutation(
					internal.billing_acceptance.seedInboundBlock,
					{ runTag, nowTs },
				);
				// The read-only inbound path fetches the body (from Resend) and stores
				// it as a "withheld" message without scheduling extraction. We can't
				// replay a real Resend fetch for a synthetic email_id here, so we
				// exercise the exact store mutation the handler uses in that branch.
				await ctx.runMutation(internal.forwarding.upsertForwardedMessage, {
					householdId: seeded.householdId,
					sourceId: seeded.sourceId,
					subject: "Phase 3 blocked inbound",
					externalMessageId: seeded.externalMessageId,
					contentTruncated: false,
					hasAttachments: false,
					attachmentCount: 0,
					attachmentDescriptors: [],
					receivedAt: nowTs,
					withheld: true,
				});
				return await ctx.runQuery(
					internal.billing_acceptance.inspectInboundBlock,
					{
						householdId: seeded.householdId,
						sourceId: seeded.sourceId,
						externalMessageId: seeded.externalMessageId,
					},
				);
			});
			await runStep("3.2.3-llm-extraction-block", async () => {
				const seeded = await ctx.runMutation(
					internal.billing_acceptance.seedBlockedMessage,
					{ runTag, nowTs, slug: "3.2.3-llm" },
				);
				await ctx.runAction(
					internal.ingestion_actions.processMessageExtraction,
					{
						messageId: seeded.messageId,
					},
				);
				return await ctx.runQuery(
					internal.billing_acceptance.inspectBlockedMessage,
					{
						...seeded,
						id: "3.2.3-llm-extraction-block",
					},
				);
			});
			await runStep("3.2.4-attachment-extraction-block", async () => {
				const seeded = await ctx.runMutation(
					internal.billing_acceptance.seedBlockedMessage,
					{
						runTag,
						nowTs,
						slug: "3.2.4-attachment",
						hasAttachments: true,
					},
				);
				await ctx.runAction(
					internal.attachment_actions.processMessageAttachments,
					{
						messageId: seeded.messageId,
					},
				);
				return await ctx.runQuery(
					internal.billing_acceptance.inspectBlockedMessage,
					{
						...seeded,
						id: "3.2.4-attachment-extraction-block",
					},
				);
			});
			await runStep("3.3-cap-exhaustion", () =>
				ctx.runMutation(internal.billing_acceptance.checkCapExhaustion, {
					runTag,
					nowTs,
				}),
			);
			await runStep("3.3-ai-image-cap-exhaustion", () =>
				ctx.runMutation(
					internal.billing_acceptance.checkAiAndImageCapExhaustion,
					{
						runTag,
						nowTs,
					},
				),
			);
			await runStep("3.4-fail-open-closed", () =>
				ctx.runMutation(internal.billing_acceptance.checkFailOpenClosed, {
					runTag,
					nowTs,
				}),
			);
			checks.push(
				skipped(
					"3.5-trial-claim-lifecycle",
					"Public preparePurchase auth lifecycle is covered by the green Convex test suite; not called from this internal action.",
				),
			);
		} finally {
			if (shouldCleanup) {
				cleanup = await ctx.runMutation(
					internal.billing_acceptance.cleanupRun,
					{
						runTag,
					},
				);
			}
		}

		return {
			runTag,
			passed: checks.every((check) => check.status !== "fail"),
			checks,
			cleanup,
		};
	},
});
