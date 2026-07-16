import {
	BILLING_WRITE_REQUIRED_CODE,
	type BillingWriteBlockReason,
	RESTORE_LINKED_ELSEWHERE_CODE,
	REVENUECAT_DEFAULT_OFFERING_ID,
	REVENUECAT_HOUSEHOLD_ENTITLEMENT_ID,
} from "@solenne/constants";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { ActionCtx, MutationCtx, QueryCtx } from "./_generated/server";
import {
	action,
	env,
	internalAction,
	internalMutation,
	internalQuery,
	mutation,
	query,
} from "./_generated/server";
import { safeRecordBillingMetricEventForMutation } from "./billing_metrics";
import {
	BILLING_PLAN_VERSION,
	type BillingPlan,
	PLAN_CONFIG,
	type UsageCap,
} from "./lib/billing_plans";
import {
	requireHouseholdMemberForQuery,
	requireHouseholdOwner,
	requireUser,
} from "./lib/helpers";

const REVENUECAT_API_BASE_URL = "https://api.revenuecat.com/v1";
const TRIAL_RESERVATION_TTL_MS = 30 * 60 * 1000;
const FAIL_OPEN_TTL_MS = 72 * 60 * 60 * 1000;
const PROVIDER_ACTIVE_SYNC_LAG_MS = 10 * 60 * 1000;
const RESTORE_LINKED_ELSEWHERE_MESSAGE =
	"This App Store purchase is linked to another Solenne account";

const usageCapValidator = v.union(v.literal("unlimited"), v.number());
const billingPlanValidator = v.union(
	v.literal("household"),
	v.literal("comp"),
	v.literal("none"),
);
const billingStatusValidator = v.union(
	v.literal("trialing"),
	v.literal("active"),
	v.literal("in_grace"),
	v.literal("expired"),
	v.literal("canceled"),
	v.literal("none"),
);
const billingSourceValidator = v.union(
	v.literal("revenuecat"),
	v.literal("manual_comp"),
);
const billingPeriodValidator = v.union(
	v.literal("monthly"),
	v.literal("annual"),
);
const managedViaValidator = v.union(v.literal("app_store"), v.literal("web"));
export const billingWriteBlockReasonValidator = v.union(
	v.literal("trial_not_started"),
	v.literal("trial_ended"),
	v.literal("subscription_inactive"),
);
const providerPurchaseInfoValidator = v.object({
	providerPurchaseKey: v.string(),
	store: v.string(),
	storeTransactionId: v.string(),
	productIdentifier: v.optional(v.string()),
	isSandbox: v.optional(v.boolean()),
	ownershipType: v.optional(v.string()),
});
const billingAccessValidator = v.object({
	planVersion: v.number(),
	plan: billingPlanValidator,
	status: billingStatusValidator,
	source: billingSourceValidator,
	entitlementActive: v.boolean(),
	caps: v.object({
		email: usageCapValidator,
		image: usageCapValidator,
		ai: usageCapValidator,
	}),
	partnerInvite: v.boolean(),
	// Whether billing enforcement is on. While dark (`ENFORCE_BILLING` off) the
	// gate booleans below still reflect entitlement, but the backend lets writes
	// through regardless.
	enforced: v.boolean(),
	canIngestEmail: v.boolean(),
	canProcessLlm: v.boolean(),
	canWritePlanning: v.boolean(),
	writeBlockReason: v.optional(billingWriteBlockReasonValidator),
	trialEndsAt: v.optional(v.number()),
	currentPeriodEnd: v.optional(v.number()),
	willRenew: v.optional(v.boolean()),
	billingPeriod: v.optional(billingPeriodValidator),
	managedVia: v.optional(managedViaValidator),
	managementUrl: v.optional(v.string()),
});

const providerStateValidator = v.object({
	plan: billingPlanValidator,
	status: billingStatusValidator,
	entitlementActive: v.boolean(),
	trialEndsAt: v.optional(v.number()),
	currentPeriodEnd: v.optional(v.number()),
	willRenew: v.optional(v.boolean()),
	billingPeriod: v.optional(billingPeriodValidator),
	managedVia: v.optional(managedViaValidator),
	managementUrl: v.optional(v.string()),
	providerPurchase: v.optional(providerPurchaseInfoValidator),
});

const billingCustomerContextValidator = v.object({
	userId: v.id("users"),
	householdId: v.id("households"),
	appUserId: v.string(),
});

type BillingStatus =
	| "trialing"
	| "active"
	| "in_grace"
	| "expired"
	| "canceled"
	| "none";
type BillingSource = "revenuecat" | "manual_comp";
type BillingPeriod = "monthly" | "annual";
type ManagedVia = "app_store" | "web";
type ProviderPurchaseInfo = {
	providerPurchaseKey: string;
	store: string;
	storeTransactionId: string;
	productIdentifier?: string;
	isSandbox?: boolean;
	ownershipType?: string;
};
type TrialClaimState =
	| "reserved"
	| "started"
	| "converted"
	| "expired"
	| "canceled";
type BillingAccess = {
	planVersion: number;
	plan: BillingPlan;
	status: BillingStatus;
	source: BillingSource;
	entitlementActive: boolean;
	caps: {
		email: UsageCap;
		image: UsageCap;
		ai: UsageCap;
	};
	partnerInvite: boolean;
	enforced: boolean;
	canIngestEmail: boolean;
	canProcessLlm: boolean;
	canWritePlanning: boolean;
	writeBlockReason?: BillingWriteBlockReason;
	trialEndsAt?: number;
	currentPeriodEnd?: number;
	willRenew?: boolean;
	billingPeriod?: BillingPeriod;
	managedVia?: ManagedVia;
	managementUrl?: string;
};
type ProviderState = {
	plan: BillingPlan;
	status: BillingStatus;
	entitlementActive: boolean;
	trialEndsAt?: number;
	currentPeriodEnd?: number;
	willRenew?: boolean;
	billingPeriod?: BillingPeriod;
	managedVia?: ManagedVia;
	managementUrl?: string;
	providerPurchase?: ProviderPurchaseInfo;
};
type AccessRowPatch = Partial<
	Pick<
		Doc<"householdBillingAccess">,
		| "plan"
		| "status"
		| "source"
		| "entitlementActive"
		| "ownerUserId"
		| "revenueCatAppUserId"
		| "trialEndsAt"
		| "currentPeriodEnd"
		| "willRenew"
		| "billingPeriod"
		| "managedVia"
		| "managementUrl"
		| "lastSyncedAt"
		| "lastKnownGoodActive"
		| "lastKnownGoodAt"
		| "lastProviderSyncFailedAt"
		| "lastProviderSyncError"
	>
>;

function restoreLinkedElsewhereError(): ConvexError<{
	code: typeof RESTORE_LINKED_ELSEWHERE_CODE;
	message: typeof RESTORE_LINKED_ELSEWHERE_MESSAGE;
}> {
	return new ConvexError({
		code: RESTORE_LINKED_ELSEWHERE_CODE,
		message: RESTORE_LINKED_ELSEWHERE_MESSAGE,
	});
}

function cleanOptionalString(value: string | undefined): string | undefined {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
}

export function isBillingEnforcementEnabled(): boolean {
	return env.ENFORCE_BILLING === "true";
}

export function isOnboardingRecoveryEmailEnabled(): boolean {
	return env.ONBOARDING_RECOVERY_EMAIL_ENABLED === "true";
}

function isActiveBillingStatus(status: BillingStatus): boolean {
	return status === "trialing" || status === "active" || status === "in_grace";
}

// Mirrors serializeAccess's canIngestEmail gate (note: NOT in_grace) — the state
// in which a household can process inbound email. Used to detect the transition
// into ingest-capable so we can drain withheld emails.
function isIngestableBillingState(
	status: BillingStatus,
	entitlementActive: boolean,
): boolean {
	return entitlementActive && (status === "trialing" || status === "active");
}

function asRevenueCatAppUserId(userId: Id<"users">): string {
	return userId;
}

function getPlanCaps(
	plan: BillingPlan,
	household: Doc<"households"> | null,
	options: { legacyUnmirrored?: boolean } = {},
): BillingAccess["caps"] {
	const config = PLAN_CONFIG[plan];
	if (options.legacyUnmirrored) {
		return {
			email: household?.emailProcessingCap ?? "unlimited",
			image: household?.imageProcessingCap ?? "unlimited",
			ai: household?.aiUsageCap ?? "unlimited",
		};
	}
	return {
		email: household?.emailProcessingCap ?? config.emailCap,
		image: household?.imageProcessingCap ?? config.imageCap,
		ai: household?.aiUsageCap ?? config.aiCap,
	};
}

function serializeAccess(args: {
	household: Doc<"households"> | null;
	plan: BillingPlan;
	status: BillingStatus;
	source: BillingSource;
	entitlementActive: boolean;
	trialEndsAt?: number;
	currentPeriodEnd?: number;
	willRenew?: boolean;
	billingPeriod?: BillingPeriod;
	managedVia?: ManagedVia;
	managementUrl?: string;
	legacyUnmirrored?: boolean;
	nowTs?: number;
}): BillingAccess {
	const caps = getPlanCaps(args.plan, args.household, {
		legacyUnmirrored: args.legacyUnmirrored,
	});
	const canUsePaidProcessingFeatures =
		args.source === "manual_comp" ||
		(args.entitlementActive &&
			(args.status === "trialing" || args.status === "active"));
	const canWritePlanning =
		!isBillingEnforcementEnabled() || args.entitlementActive;
	const writeBlockReason = canWritePlanning
		? undefined
		: getBillingWriteBlockReason({
				status: args.status,
				trialEndsAt: args.trialEndsAt,
				nowTs: args.nowTs ?? Date.now(),
			});
	return {
		planVersion: BILLING_PLAN_VERSION,
		plan: args.plan,
		status: args.status,
		source: args.source,
		entitlementActive: args.entitlementActive,
		caps,
		partnerInvite: PLAN_CONFIG[args.plan].partnerInvite,
		enforced: isBillingEnforcementEnabled(),
		canIngestEmail: canUsePaidProcessingFeatures,
		canProcessLlm: canUsePaidProcessingFeatures,
		canWritePlanning,
		writeBlockReason,
		trialEndsAt: args.trialEndsAt,
		currentPeriodEnd: args.currentPeriodEnd,
		willRenew: args.willRenew,
		billingPeriod: args.billingPeriod,
		managedVia: args.managedVia,
		managementUrl: args.managementUrl,
	};
}

function getBillingWriteBlockReason(args: {
	status: BillingStatus;
	trialEndsAt?: number;
	nowTs: number;
}): BillingWriteBlockReason {
	if (args.status === "none") return "trial_not_started";
	if (
		args.trialEndsAt !== undefined &&
		args.trialEndsAt <= args.nowTs &&
		(args.status === "expired" || args.status === "canceled")
	) {
		return "trial_ended";
	}
	return "subscription_inactive";
}

export async function requireHouseholdPlanningWriteAccess(
	ctx: MutationCtx,
	householdId: Id<"households">,
	nowTs = Date.now(),
): Promise<void> {
	const access = await getHouseholdBillingAccess(ctx, householdId, nowTs);
	if (access.canWritePlanning) return;
	const reason =
		access.writeBlockReason ??
		getBillingWriteBlockReason({
			status: access.status,
			trialEndsAt: access.trialEndsAt,
			nowTs,
		});
	throw new ConvexError({
		code: BILLING_WRITE_REQUIRED_CODE,
		reason,
		message: "An active household plan is required to change planning data.",
	});
}

async function getManualGrant(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
) {
	const [grant] = await ctx.db
		.query("billingManualGrants")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(1);
	return grant ?? null;
}

async function getAccessRow(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
) {
	const [access] = await ctx.db
		.query("householdBillingAccess")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(1);
	return access ?? null;
}

function hasRecentProviderFailure(
	row: Doc<"householdBillingAccess">,
	nowTs: number,
): boolean {
	if (row.lastProviderSyncFailedAt === undefined) return false;
	if (
		row.lastSyncedAt !== undefined &&
		row.lastProviderSyncFailedAt <= row.lastSyncedAt
	) {
		return false;
	}
	return nowTs - row.lastProviderSyncFailedAt <= FAIL_OPEN_TTL_MS;
}

function isEntitledFromAccessRow(
	row: Doc<"householdBillingAccess">,
	nowTs: number,
): boolean {
	if (
		row.entitlementActive === true &&
		isActiveBillingStatus(row.status) &&
		(row.currentPeriodEnd === undefined || row.currentPeriodEnd > nowTs)
	) {
		return true;
	}
	if (
		row.entitlementActive === true &&
		isActiveBillingStatus(row.status) &&
		row.currentPeriodEnd !== undefined &&
		row.lastSyncedAt !== undefined &&
		row.lastSyncedAt >= row.currentPeriodEnd &&
		nowTs - row.lastSyncedAt <= PROVIDER_ACTIVE_SYNC_LAG_MS
	) {
		return true;
	}
	return (
		row.lastKnownGoodActive === true &&
		row.lastKnownGoodAt !== undefined &&
		hasRecentProviderFailure(row, nowTs) &&
		nowTs - row.lastKnownGoodAt <= FAIL_OPEN_TTL_MS
	);
}

export async function getHouseholdBillingAccess(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
	nowTs = Date.now(),
): Promise<BillingAccess> {
	const household = await ctx.db.get(householdId);
	const manualGrant = await getManualGrant(ctx, householdId);
	if (manualGrant) {
		return serializeAccess({
			household,
			plan: "comp",
			status: "active",
			source: "manual_comp",
			entitlementActive: true,
			nowTs,
		});
	}

	const row = await getAccessRow(ctx, householdId);
	if (!row) {
		return serializeAccess({
			household,
			plan: "none",
			status: "none",
			source: "revenuecat",
			entitlementActive: false,
			legacyUnmirrored: !isBillingEnforcementEnabled(),
			nowTs,
		});
	}

	const entitlementActive = isEntitledFromAccessRow(row, nowTs);
	const activeRowExpired =
		!entitlementActive && isActiveBillingStatus(row.status);
	return serializeAccess({
		household,
		plan: activeRowExpired ? "none" : row.plan,
		status: activeRowExpired ? "expired" : row.status,
		source: row.source,
		entitlementActive,
		trialEndsAt: row.trialEndsAt,
		currentPeriodEnd: row.currentPeriodEnd,
		willRenew: row.willRenew,
		billingPeriod: row.billingPeriod,
		managedVia: row.managedVia,
		managementUrl: row.managementUrl,
		legacyUnmirrored: !isBillingEnforcementEnabled(),
		nowTs,
	});
}

export const tryReservePreviewExtraction = internalMutation({
	args: {
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		externalMessageId: v.string(),
	},
	returns: v.object({ reserved: v.boolean() }),
	handler: async (ctx, args) => {
		const household = await ctx.db.get(args.householdId);
		if (!household) return { reserved: false };

		// Webhook redeliveries re-run the inbound pipeline for a message that was
		// already stored. Re-issue the original decision without consuming another
		// attempt: a previously previewed message stays previewed, a previously
		// withheld one stays withheld.
		const existingMessage = await ctx.db
			.query("messages")
			.withIndex("by_sourceId_and_externalMessageId", (q) =>
				q
					.eq("sourceId", args.sourceId)
					.eq("externalMessageId", args.externalMessageId),
			)
			.unique();
		if (existingMessage) {
			return { reserved: existingMessage.previewExtraction === true };
		}

		const access = await getHouseholdBillingAccess(ctx, args.householdId);
		if (access.entitlementActive || access.status !== "none") {
			return { reserved: false };
		}

		const creator = await ctx.db.get(household.createdBy);
		if (creator?.mobileOnboardingCohort !== "v2") {
			return { reserved: false };
		}

		// The preview allows three cost-bearing attempts. Its success latch is set
		// at extraction completion in ingestion.ts after candidates are persisted.
		const attempts = household.previewExtractionAttempts ?? 0;
		if (household.previewExtractionSucceededAt !== undefined || attempts >= 3) {
			return { reserved: false };
		}

		await ctx.db.patch(household._id, {
			previewExtractionAttempts: attempts + 1,
		});
		return { reserved: true };
	},
});

async function upsertAccessRow(
	ctx: MutationCtx,
	householdId: Id<"households">,
	patch: AccessRowPatch,
) {
	const existing = await getAccessRow(ctx, householdId);
	if (existing) {
		await ctx.db.patch(existing._id, patch);
		return existing._id;
	}
	return await ctx.db.insert("householdBillingAccess", {
		householdId,
		plan: patch.plan ?? "none",
		status: patch.status ?? "none",
		source: patch.source ?? "revenuecat",
		entitlementActive: patch.entitlementActive ?? false,
		ownerUserId: patch.ownerUserId,
		revenueCatAppUserId: patch.revenueCatAppUserId,
		trialEndsAt: patch.trialEndsAt,
		currentPeriodEnd: patch.currentPeriodEnd,
		willRenew: patch.willRenew,
		billingPeriod: patch.billingPeriod,
		managedVia: patch.managedVia,
		managementUrl: patch.managementUrl,
		lastSyncedAt: patch.lastSyncedAt ?? Date.now(),
		lastKnownGoodActive: patch.lastKnownGoodActive ?? false,
		lastKnownGoodAt: patch.lastKnownGoodAt,
		lastProviderSyncFailedAt: patch.lastProviderSyncFailedAt,
		lastProviderSyncError: patch.lastProviderSyncError,
	});
}

function isStrictProviderPurchase(
	providerPurchase: ProviderPurchaseInfo | undefined,
): providerPurchase is ProviderPurchaseInfo {
	return providerPurchase?.store === "app_store";
}

function isProviderPurchaseConflict(
	row: Doc<"billingProviderPurchases">,
	args: {
		householdId: Id<"households">;
		ownerUserId: Id<"users">;
		appUserId: string;
	},
): boolean {
	return (
		row.householdId !== args.householdId ||
		row.ownerUserId !== args.ownerUserId ||
		row.revenueCatAppUserId !== args.appUserId
	);
}

async function getProviderPurchaseRow(
	ctx: QueryCtx | MutationCtx,
	providerPurchaseKey: string,
) {
	return await ctx.db
		.query("billingProviderPurchases")
		.withIndex("by_providerPurchaseKey", (q) =>
			q.eq("providerPurchaseKey", providerPurchaseKey),
		)
		.unique();
}

async function ensureProviderPurchaseCanLink(
	ctx: MutationCtx,
	args: {
		state: ProviderState;
		householdId: Id<"households">;
		ownerUserId: Id<"users">;
		appUserId: string;
		requireProviderPurchaseKeyForRestore?: boolean;
	},
) {
	if (
		args.requireProviderPurchaseKeyForRestore === true &&
		args.state.entitlementActive &&
		args.state.managedVia === "app_store" &&
		!args.state.providerPurchase
	) {
		throw restoreLinkedElsewhereError();
	}
	const providerPurchase = args.state.providerPurchase;
	if (
		!args.state.entitlementActive ||
		!isStrictProviderPurchase(providerPurchase)
	) {
		return;
	}
	const existing = await getProviderPurchaseRow(
		ctx,
		providerPurchase.providerPurchaseKey,
	);
	if (existing && isProviderPurchaseConflict(existing, args)) {
		throw restoreLinkedElsewhereError();
	}
}

async function upsertProviderPurchaseLedger(
	ctx: MutationCtx,
	args: {
		providerPurchase: ProviderPurchaseInfo | undefined;
		householdId: Id<"households">;
		ownerUserId: Id<"users">;
		appUserId: string;
		status: BillingStatus;
		entitlementActive: boolean;
		nowTs: number;
	},
) {
	if (!args.providerPurchase) return;
	const existing = await getProviderPurchaseRow(
		ctx,
		args.providerPurchase.providerPurchaseKey,
	);
	if (existing) {
		if (
			args.entitlementActive &&
			isStrictProviderPurchase(args.providerPurchase) &&
			isProviderPurchaseConflict(existing, args)
		) {
			throw restoreLinkedElsewhereError();
		}
		await ctx.db.patch(existing._id, {
			store: args.providerPurchase.store,
			storeTransactionId: args.providerPurchase.storeTransactionId,
			productIdentifier: args.providerPurchase.productIdentifier,
			isSandbox: args.providerPurchase.isSandbox,
			ownershipType: args.providerPurchase.ownershipType,
			householdId: args.householdId,
			ownerUserId: args.ownerUserId,
			revenueCatAppUserId: args.appUserId,
			status: args.status,
			entitlementActive: args.entitlementActive,
			lastSeenAt: args.nowTs,
		});
		return;
	}
	await ctx.db.insert("billingProviderPurchases", {
		providerPurchaseKey: args.providerPurchase.providerPurchaseKey,
		store: args.providerPurchase.store,
		storeTransactionId: args.providerPurchase.storeTransactionId,
		productIdentifier: args.providerPurchase.productIdentifier,
		isSandbox: args.providerPurchase.isSandbox,
		ownershipType: args.providerPurchase.ownershipType,
		householdId: args.householdId,
		ownerUserId: args.ownerUserId,
		revenueCatAppUserId: args.appUserId,
		status: args.status,
		entitlementActive: args.entitlementActive,
		firstSeenAt: args.nowTs,
		lastSeenAt: args.nowTs,
	});
}

async function getCurrentHouseholdForUser(
	ctx: QueryCtx | MutationCtx,
	userId: Id<"users">,
	preferredHouseholdId?: Id<"households">,
) {
	if (preferredHouseholdId !== undefined) {
		const membership = await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId_and_userId", (q) =>
				q.eq("householdId", preferredHouseholdId).eq("userId", userId),
			)
			.unique();
		if (!membership || membership.status !== "active") {
			throw new ConvexError("Not an active member of this household");
		}
		return preferredHouseholdId;
	}

	const user = await ctx.db.get(userId);
	if (user?.defaultHouseholdId !== undefined) {
		const membership = await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId_and_userId", (q) =>
				q.eq("householdId", user.defaultHouseholdId!).eq("userId", userId),
			)
			.unique();
		if (membership?.status === "active") {
			return user.defaultHouseholdId;
		}
	}

	const memberships = await ctx.db
		.query("householdMembers")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.take(20);
	const membership = memberships.find((entry) => entry.status === "active");
	if (!membership) throw new ConvexError("No current household");
	return membership.householdId;
}

async function getBillingCustomerByUserId(
	ctx: QueryCtx | MutationCtx,
	userId: Id<"users">,
) {
	return await ctx.db
		.query("billingCustomers")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.unique();
}

async function ensureBillingCustomer(
	ctx: MutationCtx,
	userId: Id<"users">,
	nowTs: number,
) {
	const appUserId = asRevenueCatAppUserId(userId);
	const byUser = await getBillingCustomerByUserId(ctx, userId);
	if (byUser) {
		if (byUser.revenueCatAppUserId !== appUserId) {
			await ctx.db.patch(byUser._id, {
				revenueCatAppUserId: appUserId,
				updatedAt: nowTs,
			});
		}
		return { ...byUser, revenueCatAppUserId: appUserId };
	}

	const byAppUserId = await ctx.db
		.query("billingCustomers")
		.withIndex("by_revenueCatAppUserId", (q) =>
			q.eq("revenueCatAppUserId", appUserId),
		)
		.unique();
	if (byAppUserId && byAppUserId.userId !== userId) {
		throw new ConvexError("RevenueCat customer is already linked");
	}
	if (byAppUserId) {
		return byAppUserId;
	}

	const customerId = await ctx.db.insert("billingCustomers", {
		userId,
		revenueCatAppUserId: appUserId,
		createdAt: nowTs,
		updatedAt: nowTs,
	});
	const customer = await ctx.db.get(customerId);
	if (!customer) throw new ConvexError("Failed to create billing customer");
	return customer;
}

function isUnexpiredReservedClaim(
	claim: Doc<"billingTrialClaims">,
	nowTs: number,
): boolean {
	return (
		claim.state === "reserved" &&
		(claim.expiresAt === undefined || claim.expiresAt > nowTs)
	);
}

function isBlockingTrialClaim(
	claim: Doc<"billingTrialClaims">,
	nowTs: number,
): boolean {
	if (claim.state !== "reserved") return true;
	return claim.expiresAt === undefined || claim.expiresAt > nowTs;
}

async function getRelevantTrialClaims(
	ctx: QueryCtx | MutationCtx,
	args: {
		householdId: Id<"households">;
		ownerUserId: Id<"users">;
		revenueCatAppUserId: string;
	},
) {
	const claimMap = new Map<string, Doc<"billingTrialClaims">>();
	const claimBatches = await Promise.all([
		ctx.db
			.query("billingTrialClaims")
			.withIndex("by_householdId", (q) => q.eq("householdId", args.householdId))
			.take(20),
		ctx.db
			.query("billingTrialClaims")
			.withIndex("by_ownerUserId", (q) => q.eq("ownerUserId", args.ownerUserId))
			.take(20),
		ctx.db
			.query("billingTrialClaims")
			.withIndex("by_revenueCatAppUserId", (q) =>
				q.eq("revenueCatAppUserId", args.revenueCatAppUserId),
			)
			.take(20),
	]);
	for (const batch of claimBatches) {
		for (const claim of batch) claimMap.set(claim._id, claim);
	}
	return Array.from(claimMap.values());
}

function isSameClaimSubject(
	claim: Doc<"billingTrialClaims">,
	args: {
		householdId: Id<"households">;
		ownerUserId: Id<"users">;
		revenueCatAppUserId: string;
	},
) {
	return (
		claim.householdId === args.householdId &&
		claim.ownerUserId === args.ownerUserId &&
		claim.revenueCatAppUserId === args.revenueCatAppUserId
	);
}

async function expireStaleReservations(
	ctx: MutationCtx,
	claims: Doc<"billingTrialClaims">[],
	nowTs: number,
) {
	for (const claim of claims) {
		if (
			claim.state === "reserved" &&
			claim.expiresAt !== undefined &&
			claim.expiresAt <= nowTs
		) {
			await ctx.db.delete(claim._id);
		}
	}
}

export const getAccess = query({
	args: {
		householdId: v.id("households"),
		nowTs: v.optional(v.number()),
	},
	returns: v.union(v.null(), billingAccessValidator),
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return null;
		return await getHouseholdBillingAccess(
			ctx,
			args.householdId,
			args.nowTs ?? Date.now(),
		);
	},
});

export const getAccessForHousehold = internalQuery({
	args: {
		householdId: v.id("households"),
		nowTs: v.optional(v.number()),
	},
	returns: billingAccessValidator,
	handler: async (ctx, args) =>
		await getHouseholdBillingAccess(
			ctx,
			args.householdId,
			args.nowTs ?? Date.now(),
		),
});

export const isEnforcementEnabled = internalQuery({
	args: {},
	returns: v.boolean(),
	handler: async () => isBillingEnforcementEnabled(),
});

export const grantComp = internalMutation({
	args: {
		householdId: v.id("households"),
		reason: v.string(),
		nowTs: v.optional(v.number()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const household = await ctx.db.get(args.householdId);
		if (!household) throw new ConvexError("Household not found");

		const nowTs = args.nowTs ?? Date.now();
		const existing = await getManualGrant(ctx, args.householdId);
		if (!existing) {
			await ctx.db.insert("billingManualGrants", {
				householdId: args.householdId,
				grantedByUserId: household.createdBy,
				reason: args.reason,
				createdAt: nowTs,
			});
		}

		await upsertAccessRow(ctx, args.householdId, {
			plan: "comp",
			status: "active",
			source: "manual_comp",
			entitlementActive: true,
			ownerUserId: household.createdBy,
			lastSyncedAt: nowTs,
			lastKnownGoodActive: true,
			lastKnownGoodAt: nowTs,
			lastProviderSyncFailedAt: undefined,
			lastProviderSyncError: undefined,
		});
		// A comp grant makes the household ingest-capable, so drain any withheld
		// emails. Idempotent — a no-op when there's nothing stored.
		await ctx.scheduler.runAfter(
			0,
			internal.ingestion.reingestWithheldForHousehold,
			{ householdId: args.householdId },
		);
		return null;
	},
});

// One-time migration: the old `createHousehold` set `*Cap="unlimited"` on every
// household. Since the override beats plan-config, those auto-set values would keep
// legacy households unlimited even after they subscribe. Null the `"unlimited"`
// overrides so they fall through to plan-config; preserve deliberate numeric limits.
// Run with `npx convex run billing:clearLegacyUnlimitedCaps` (pass `{dryRun:true}` to preview).
export const clearLegacyUnlimitedCaps = internalMutation({
	args: { dryRun: v.optional(v.boolean()) },
	returns: v.object({ scanned: v.number(), cleared: v.number() }),
	handler: async (ctx, args) => {
		const households = await ctx.db.query("households").collect();
		let cleared = 0;
		for (const household of households) {
			const patch: {
				emailProcessingCap?: undefined;
				imageProcessingCap?: undefined;
				aiUsageCap?: undefined;
			} = {};
			if (household.emailProcessingCap === "unlimited") {
				patch.emailProcessingCap = undefined;
			}
			if (household.imageProcessingCap === "unlimited") {
				patch.imageProcessingCap = undefined;
			}
			if (household.aiUsageCap === "unlimited") {
				patch.aiUsageCap = undefined;
			}
			if (Object.keys(patch).length === 0) continue;
			cleared += 1;
			if (!args.dryRun) await ctx.db.patch(household._id, patch);
		}
		return { scanned: households.length, cleared };
	},
});

export const preparePurchase = mutation({
	args: {
		householdId: v.optional(v.id("households")),
		nowTs: v.optional(v.number()),
	},
	returns: v.object({
		appUserId: v.string(),
		offeringId: v.string(),
	}),
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const householdId = await getCurrentHouseholdForUser(
			ctx,
			userId,
			args.householdId,
		);
		const membership = await requireHouseholdOwner(ctx, householdId);
		if (membership.status !== "active") {
			throw new ConvexError("Owner access required");
		}

		const nowTs = args.nowTs ?? Date.now();
		const customer = await ensureBillingCustomer(ctx, userId, nowTs);
		const claimSubject = {
			householdId,
			ownerUserId: userId,
			revenueCatAppUserId: customer.revenueCatAppUserId,
		};

		const claims = await getRelevantTrialClaims(ctx, claimSubject);
		await expireStaleReservations(ctx, claims, nowTs);
		const activeSameReservation = claims.find(
			(claim) =>
				isSameClaimSubject(claim, claimSubject) &&
				isUnexpiredReservedClaim(claim, nowTs),
		);
		if (!activeSameReservation) {
			// Only a trial claimed by a *different* household/owner/app-user is the
			// abuse we block. A consumed claim for this same subject just means this
			// household already used its trial — a lapsed owner re-subscribing (at
			// full price; the store enforces intro eligibility) must not be blocked,
			// and gets no new trial reservation.
			const conflictingClaim = claims.find(
				(claim) =>
					isBlockingTrialClaim(claim, nowTs) &&
					!isSameClaimSubject(claim, claimSubject),
			);
			if (conflictingClaim) {
				throw new ConvexError("A trial has already been claimed");
			}
			const sameSubjectTrialUsed = claims.some(
				(claim) =>
					isSameClaimSubject(claim, claimSubject) && claim.state !== "reserved",
			);
			if (!sameSubjectTrialUsed) {
				await ctx.db.insert("billingTrialClaims", {
					householdId,
					ownerUserId: userId,
					revenueCatAppUserId: customer.revenueCatAppUserId,
					state: "reserved",
					reservedAt: nowTs,
					expiresAt: nowTs + TRIAL_RESERVATION_TTL_MS,
					updatedAt: nowTs,
				});
			}
		}

		const accessRows = await ctx.db
			.query("householdBillingAccess")
			.withIndex("by_revenueCatAppUserId", (q) =>
				q.eq("revenueCatAppUserId", customer.revenueCatAppUserId),
			)
			.take(10);
		if (accessRows.some((row) => row.householdId !== householdId)) {
			throw new ConvexError("RevenueCat customer is already linked");
		}

		await upsertAccessRow(ctx, householdId, {
			plan: "none",
			status: "none",
			source: "revenuecat",
			entitlementActive: false,
			ownerUserId: userId,
			revenueCatAppUserId: customer.revenueCatAppUserId,
			lastSyncedAt: nowTs,
			lastKnownGoodActive: false,
			lastKnownGoodAt: undefined,
		});
		await safeRecordBillingMetricEventForMutation(ctx, {
			householdId,
			userId,
			revenueCatAppUserId: customer.revenueCatAppUserId,
			name: "checkout_prepared",
			source: "convex",
			idempotencyKey: `checkout_prepared:${householdId}:${customer.revenueCatAppUserId}:${nowTs}`,
			createdAt: nowTs,
			metadata: { offeringId: REVENUECAT_DEFAULT_OFFERING_ID },
		});

		return {
			appUserId: customer.revenueCatAppUserId,
			offeringId: REVENUECAT_DEFAULT_OFFERING_ID,
		};
	},
});

export const getCurrentPreparedCustomer = internalQuery({
	args: {
		householdId: v.optional(v.id("households")),
	},
	returns: billingCustomerContextValidator,
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const householdId = await getCurrentHouseholdForUser(
			ctx,
			userId,
			args.householdId,
		);
		await requireHouseholdOwner(ctx, householdId);
		const customer = await getBillingCustomerByUserId(ctx, userId);
		if (!customer) throw new ConvexError("Billing purchase is not prepared");
		return {
			userId,
			householdId,
			appUserId: customer.revenueCatAppUserId,
		};
	},
});

// Owner-gated context for minting a Stripe billing-portal session. Returns the
// subscriber email (used to resolve the Stripe `cus_…` when not yet cached) and
// any cached customer id. Auth + ownership are enforced here so the Node action
// in `billing_portal.ts` never trusts a client-supplied identifier.
export const getPortalContext = internalQuery({
	args: {
		householdId: v.optional(v.id("households")),
	},
	returns: v.object({
		householdId: v.id("households"),
		ownerEmail: v.optional(v.string()),
		stripeCustomerId: v.optional(v.string()),
	}),
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const householdId = await getCurrentHouseholdForUser(
			ctx,
			userId,
			args.householdId,
		);
		await requireHouseholdOwner(ctx, householdId);
		const row = await getAccessRow(ctx, householdId);
		const ownerUserId = row?.ownerUserId ?? userId;
		const ownerUser = await ctx.db.get(ownerUserId);
		return {
			householdId,
			ownerEmail: ownerUser?.email ?? undefined,
			stripeCustomerId: row?.stripeCustomerId ?? undefined,
		};
	},
});

// Cache the resolved Stripe customer id so subsequent portal opens skip the
// lookup. Patched (not replaced) so it survives RevenueCat webhook syncs.
export const setStripeCustomerId = internalMutation({
	args: {
		householdId: v.id("households"),
		stripeCustomerId: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const row = await getAccessRow(ctx, args.householdId);
		if (row && row.stripeCustomerId !== args.stripeCustomerId) {
			await ctx.db.patch(row._id, { stripeCustomerId: args.stripeCustomerId });
		}
		return null;
	},
});

export const ensureCurrentRestoreCustomer = internalMutation({
	args: {
		householdId: v.optional(v.id("households")),
		nowTs: v.optional(v.number()),
	},
	returns: billingCustomerContextValidator,
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const householdId = await getCurrentHouseholdForUser(
			ctx,
			userId,
			args.householdId,
		);
		const membership = await requireHouseholdOwner(ctx, householdId);
		if (membership.status !== "active") {
			throw new ConvexError("Owner access required");
		}

		const manualGrant = await getManualGrant(ctx, householdId);
		if (manualGrant) {
			throw new ConvexError("Billing is managed manually");
		}

		const nowTs = args.nowTs ?? Date.now();
		const appUserId = asRevenueCatAppUserId(userId);
		const householdAccess = await getAccessRow(ctx, householdId);
		if (householdAccess?.source === "manual_comp") {
			throw new ConvexError("Billing is managed manually");
		}
		if (
			householdAccess?.revenueCatAppUserId !== undefined &&
			householdAccess.revenueCatAppUserId !== appUserId
		) {
			throw new ConvexError("Household billing is linked to another customer");
		}

		const accessRows = await ctx.db
			.query("householdBillingAccess")
			.withIndex("by_revenueCatAppUserId", (q) =>
				q.eq("revenueCatAppUserId", appUserId),
			)
			.take(10);
		if (accessRows.some((row) => row.householdId !== householdId)) {
			throw new ConvexError("RevenueCat customer is already linked");
		}

		const customer = await ensureBillingCustomer(ctx, userId, nowTs);
		return {
			userId,
			householdId,
			appUserId: customer.revenueCatAppUserId,
		};
	},
});

function asRecord(value: unknown): Record<string, unknown> | null {
	return value !== null && typeof value === "object"
		? (value as Record<string, unknown>)
		: null;
}

function asString(value: unknown): string | undefined {
	return typeof value === "string" ? value : undefined;
}

function asStringOrNumber(value: unknown): string | undefined {
	if (typeof value === "string") return cleanOptionalString(value);
	if (typeof value === "number" && Number.isFinite(value)) return String(value);
	return undefined;
}

function asBoolean(value: unknown): boolean | undefined {
	return typeof value === "boolean" ? value : undefined;
}

function parseDateMs(value: unknown): number | undefined {
	if (typeof value !== "string") return undefined;
	const parsed = Date.parse(value);
	return Number.isFinite(parsed) ? parsed : undefined;
}

function getSubscriber(payload: unknown): Record<string, unknown> {
	const root = asRecord(payload) ?? {};
	return asRecord(root.subscriber) ?? {};
}

function getRecordMap(value: unknown): Record<string, Record<string, unknown>> {
	const record = asRecord(value) ?? {};
	const result: Record<string, Record<string, unknown>> = {};
	for (const [key, item] of Object.entries(record)) {
		const itemRecord = asRecord(item);
		if (itemRecord) result[key] = itemRecord;
	}
	return result;
}

function getRelevantSubscription(
	subscriber: Record<string, unknown>,
	entitlement: Record<string, unknown> | undefined,
) {
	const subscriptions = getRecordMap(subscriber.subscriptions);
	const productIdentifier = asString(entitlement?.product_identifier);
	if (productIdentifier && subscriptions[productIdentifier]) {
		return subscriptions[productIdentifier];
	}
	for (const [productId, subscription] of Object.entries(subscriptions)) {
		if (productId.startsWith("life.solenne.household.")) {
			return subscription;
		}
	}
	return undefined;
}

// RevenueCat store product identifiers → billing period. App Store/Play ids follow
// `life.solenne.household.<period>`; Stripe (web) products are opaque `prod_…` ids, so
// they're mapped explicitly. Unknown identifiers fall through to `undefined`.
const STRIPE_PRODUCT_PERIODS: Record<string, BillingPeriod> = {
	prod_UirnbOsL9uiygB: "annual", // Household Annual (Web) — Stripe production
	prod_UirmAevjFMCNod: "monthly", // Household Monthly (Web) — Stripe production
	prod_Ul8tx7o9Ei0GJS: "annual", // Household Annual — Stripe sandbox
	prod_Ul8t0OpGk0VfDW: "monthly", // Household Monthly — Stripe sandbox
};

function classifyBillingPeriod(
	productIdentifier: string | undefined,
): BillingPeriod | undefined {
	if (!productIdentifier) return undefined;
	const mapped = STRIPE_PRODUCT_PERIODS[productIdentifier];
	if (mapped) return mapped;
	const lower = productIdentifier.toLowerCase();
	if (lower.includes("annual") || lower.includes("yearly")) return "annual";
	if (lower.includes("monthly")) return "monthly";
	return undefined;
}

function classifyManagedVia(
	subscription: Record<string, unknown> | undefined,
): ManagedVia | undefined {
	if (!subscription) return undefined;
	const store = asString(subscription.store)?.toUpperCase();
	if (store === "APP_STORE" || store === "PLAY_STORE") return "app_store";
	if (store === "STRIPE") return "web";
	return undefined;
}

function getRelevantProductIdentifier(
	subscriber: Record<string, unknown>,
	entitlement: Record<string, unknown> | undefined,
): string | undefined {
	const fromEntitlement = asString(entitlement?.product_identifier);
	if (fromEntitlement) return fromEntitlement;
	const subscriptions = getRecordMap(subscriber.subscriptions);
	return Object.keys(subscriptions).find((id) =>
		id.startsWith("life.solenne.household."),
	);
}

function getProviderPurchaseInfo(
	subscription: Record<string, unknown> | undefined,
	productIdentifier: string | undefined,
): ProviderPurchaseInfo | undefined {
	if (!subscription) return undefined;
	const store = cleanOptionalString(
		asString(subscription.store),
	)?.toLowerCase();
	const storeTransactionId = asStringOrNumber(
		subscription.store_transaction_id,
	);
	if (!store || !storeTransactionId) return undefined;

	const providerPurchase: ProviderPurchaseInfo = {
		providerPurchaseKey: `${store}:${storeTransactionId}`,
		store,
		storeTransactionId,
	};
	if (productIdentifier) providerPurchase.productIdentifier = productIdentifier;
	const isSandbox = asBoolean(subscription.is_sandbox);
	if (isSandbox !== undefined) providerPurchase.isSandbox = isSandbox;
	const ownershipType = cleanOptionalString(
		asString(subscription.ownership_type),
	);
	if (ownershipType) providerPurchase.ownershipType = ownershipType;
	return providerPurchase;
}

function deriveProviderState(payload: unknown, nowTs: number): ProviderState {
	const subscriber = getSubscriber(payload);
	const entitlements = getRecordMap(subscriber.entitlements);
	const entitlement = entitlements[REVENUECAT_HOUSEHOLD_ENTITLEMENT_ID];
	const subscription = getRelevantSubscription(subscriber, entitlement);
	const productIdentifier = getRelevantProductIdentifier(
		subscriber,
		entitlement,
	);
	const billingPeriod = classifyBillingPeriod(productIdentifier);
	const managedVia = classifyManagedVia(subscription);
	const providerPurchase = getProviderPurchaseInfo(
		subscription,
		productIdentifier,
	);
	const entitlementExpiresAt = parseDateMs(entitlement?.expires_date);
	const subscriptionExpiresAt = parseDateMs(subscription?.expires_date);
	const graceEndsAt =
		parseDateMs(entitlement?.grace_period_expires_date) ??
		parseDateMs(subscription?.grace_period_expires_date);
	const currentPeriodEnd = entitlementExpiresAt ?? subscriptionExpiresAt;
	const periodType = asString(subscription?.period_type)?.toLowerCase();
	const billingIssueDetectedAt = parseDateMs(
		subscription?.billing_issues_detected_at,
	);
	const unsubscribeDetectedAt = parseDateMs(
		subscription?.unsubscribe_detected_at,
	);
	const refundedAt = parseDateMs(subscription?.refunded_at);
	const managementUrl = cleanOptionalString(
		asString(subscriber.management_url),
	);

	if (!entitlement && !subscription) {
		return {
			plan: "none",
			status: "none",
			entitlementActive: false,
			managedVia,
			managementUrl,
			providerPurchase,
		};
	}

	const accessPeriodActive =
		currentPeriodEnd === undefined ||
		currentPeriodEnd === null ||
		currentPeriodEnd > nowTs;
	const explicitGraceActive = graceEndsAt !== undefined && graceEndsAt > nowTs;
	// RevenueCat keeps Stripe's retry/grace window inside `expires_date`, so
	// `grace_period_expires_date` remains null for Stripe subscriptions. A
	// billing issue while that provider access window is still open is the
	// canonical retry state; webhook types only trigger this REST refetch.
	const inGrace =
		explicitGraceActive ||
		(billingIssueDetectedAt !== undefined && accessPeriodActive);
	const status: BillingStatus = inGrace
		? "in_grace"
		: accessPeriodActive
			? periodType === "trial"
				? "trialing"
				: "active"
			: unsubscribeDetectedAt !== undefined || refundedAt !== undefined
				? "canceled"
				: "expired";
	const entitlementActive =
		status === "trialing" || status === "active" || inGrace;

	return {
		plan: entitlementActive ? "household" : "none",
		status,
		entitlementActive,
		trialEndsAt: status === "trialing" ? currentPeriodEnd : undefined,
		currentPeriodEnd: currentPeriodEnd ?? graceEndsAt,
		willRenew:
			entitlementActive &&
			unsubscribeDetectedAt === undefined &&
			billingIssueDetectedAt === undefined &&
			refundedAt === undefined,
		billingPeriod,
		managedVia,
		managementUrl,
		providerPurchase,
	};
}

async function fetchRevenueCatCustomerInfo(
	appUserId: string,
): Promise<unknown> {
	const apiKey = cleanOptionalString(env.REVENUECAT_SECRET_API_KEY);
	if (!apiKey) {
		throw new ConvexError("RevenueCat API key is not configured");
	}
	const response = await fetch(
		`${REVENUECAT_API_BASE_URL}/subscribers/${encodeURIComponent(appUserId)}`,
		{
			method: "GET",
			headers: {
				Accept: "application/json",
				Authorization: `Bearer ${apiKey}`,
			},
		},
	);
	if (!response.ok) {
		const body = await response.text();
		throw new Error(
			`RevenueCat sync failed: ${response.status} ${body.slice(0, 500)}`,
		);
	}
	return await response.json();
}

export const applyRevenueCatSync = internalMutation({
	args: {
		appUserId: v.string(),
		state: providerStateValidator,
		syncedAt: v.number(),
		preferredHouseholdId: v.optional(v.id("households")),
		preferredOwnerUserId: v.optional(v.id("users")),
		skipUnentitledAccessInsert: v.optional(v.boolean()),
		requireProviderPurchaseKeyForRestore: v.optional(v.boolean()),
	},
	returns: billingAccessValidator,
	handler: async (ctx, args) => {
		const accessRows = await ctx.db
			.query("householdBillingAccess")
			.withIndex("by_revenueCatAppUserId", (q) =>
				q.eq("revenueCatAppUserId", args.appUserId),
			)
			.take(10);
		const customer = await ctx.db
			.query("billingCustomers")
			.withIndex("by_revenueCatAppUserId", (q) =>
				q.eq("revenueCatAppUserId", args.appUserId),
			)
			.unique();
		const claims = await ctx.db
			.query("billingTrialClaims")
			.withIndex("by_revenueCatAppUserId", (q) =>
				q.eq("revenueCatAppUserId", args.appUserId),
			)
			.take(20);
		const activeClaim =
			claims.find((claim) =>
				["reserved", "started", "converted"].includes(claim.state),
			) ?? claims[0];
		if (
			args.preferredHouseholdId !== undefined &&
			accessRows.some((row) => row.householdId !== args.preferredHouseholdId)
		) {
			throw new ConvexError("RevenueCat customer is already linked");
		}
		const targetAccessRow =
			args.preferredHouseholdId === undefined
				? accessRows[0]
				: (accessRows.find(
						(row) => row.householdId === args.preferredHouseholdId,
					) ?? null);
		let householdId =
			args.preferredHouseholdId ??
			targetAccessRow?.householdId ??
			activeClaim?.householdId;
		if (!householdId && customer) {
			householdId = await getCurrentHouseholdForUser(ctx, customer.userId);
		}
		const ownerUserId =
			args.preferredOwnerUserId ??
			targetAccessRow?.ownerUserId ??
			activeClaim?.ownerUserId ??
			customer?.userId;
		if (!householdId || !ownerUserId) {
			throw new ConvexError("No mapped Solenne billing customer");
		}

		await ensureProviderPurchaseCanLink(ctx, {
			state: args.state,
			householdId,
			ownerUserId,
			appUserId: args.appUserId,
			requireProviderPurchaseKeyForRestore:
				args.requireProviderPurchaseKeyForRestore,
		});

		const householdClaims = claims.filter(
			(claim) => claim.householdId === householdId,
		);
		if (
			args.skipUnentitledAccessInsert === true &&
			!args.state.entitlementActive &&
			!targetAccessRow &&
			householdClaims.length === 0
		) {
			return await getHouseholdBillingAccess(ctx, householdId, args.syncedAt);
		}

		const knownGoodActive = args.state.entitlementActive;
		const previousAccessRow = targetAccessRow;
		await upsertAccessRow(ctx, householdId, {
			plan: args.state.plan,
			status: args.state.status,
			source: "revenuecat",
			entitlementActive: args.state.entitlementActive,
			ownerUserId,
			revenueCatAppUserId: args.appUserId,
			trialEndsAt: args.state.trialEndsAt,
			currentPeriodEnd: args.state.currentPeriodEnd,
			willRenew: args.state.willRenew,
			billingPeriod: args.state.billingPeriod,
			managedVia: args.state.managedVia,
			managementUrl: args.state.managementUrl,
			lastSyncedAt: args.syncedAt,
			lastKnownGoodActive: knownGoodActive,
			lastKnownGoodAt: knownGoodActive ? args.syncedAt : undefined,
			lastProviderSyncFailedAt: undefined,
			lastProviderSyncError: undefined,
		});
		await upsertProviderPurchaseLedger(ctx, {
			providerPurchase: args.state.providerPurchase,
			householdId,
			ownerUserId,
			appUserId: args.appUserId,
			status: args.state.status,
			entitlementActive: args.state.entitlementActive,
			nowTs: args.syncedAt,
		});

		if (householdClaims.length === 0) {
			// The reservation may have been swept (deleted) before the trial
			// actually started. Record consumption from provider state so a later
			// trial on another household is still blocked.
			const initialState = initialConsumedClaimState(args.state.status);
			if (initialState) {
				await ctx.db.insert("billingTrialClaims", {
					householdId,
					ownerUserId,
					revenueCatAppUserId: args.appUserId,
					state: initialState,
					reservedAt: args.syncedAt,
					updatedAt: args.syncedAt,
				});
			}
		} else {
			for (const claim of householdClaims) {
				const nextState = getNextClaimState(claim.state, args.state.status);
				if (nextState !== claim.state) {
					await ctx.db.patch(claim._id, {
						state: nextState,
						updatedAt: args.syncedAt,
					});
				}
			}
		}
		await recordBillingLifecycleEvents(ctx, {
			householdId,
			ownerUserId,
			appUserId: args.appUserId,
			previous: previousAccessRow,
			state: args.state,
			syncedAt: args.syncedAt,
		});

		// When the household transitions into ingest-capable (e.g. starts a trial
		// or subscribes), drain any emails that were stored-but-withheld while it
		// was read-only.
		const wasIngestable = previousAccessRow
			? isIngestableBillingState(
					previousAccessRow.status,
					previousAccessRow.entitlementActive,
				)
			: false;
		const nowIngestable = isIngestableBillingState(
			args.state.status,
			args.state.entitlementActive,
		);
		if (!wasIngestable && nowIngestable) {
			await ctx.scheduler.runAfter(
				0,
				internal.ingestion.reingestWithheldForHousehold,
				{ householdId },
			);
		}

		return await getHouseholdBillingAccess(ctx, householdId, args.syncedAt);
	},
});

function getNextClaimState(
	currentState: TrialClaimState,
	status: BillingStatus,
): TrialClaimState {
	if (currentState === "converted" || currentState === "canceled") {
		return currentState;
	}
	if (status === "trialing") return "started";
	if (status === "active") return "converted";
	if (status === "expired") return "expired";
	if (status === "canceled") return "canceled";
	return currentState;
}

// When no surviving claim exists, only positive-entitlement states prove a
// trial/subscription was actually used and should block re-trialing.
function initialConsumedClaimState(
	status: BillingStatus,
): TrialClaimState | null {
	if (status === "trialing") return "started";
	if (status === "active" || status === "in_grace") return "converted";
	return null;
}

async function recordBillingLifecycleEvents(
	ctx: MutationCtx,
	args: {
		householdId: Id<"households">;
		ownerUserId?: Id<"users">;
		appUserId: string;
		previous: Doc<"householdBillingAccess"> | null;
		state: ProviderState;
		syncedAt: number;
	},
) {
	const base = {
		householdId: args.householdId,
		userId: args.ownerUserId,
		revenueCatAppUserId: args.appUserId,
		source: "revenuecat" as const,
		createdAt: args.syncedAt,
		metadata: {
			status: args.state.status,
			plan: args.state.plan,
			entitlementActive: args.state.entitlementActive,
		},
	};
	const previousStatus = args.previous?.status;
	if (args.state.status === "trialing" && previousStatus !== "trialing") {
		await safeRecordBillingMetricEventForMutation(ctx, {
			...base,
			name: "trial_started",
			idempotencyKey: `trial_started:${args.householdId}:${args.appUserId}`,
		});
	}
	if (args.state.status === "active" && previousStatus === "trialing") {
		await safeRecordBillingMetricEventForMutation(ctx, {
			...base,
			name: "trial_converted",
			idempotencyKey: `trial_converted:${args.householdId}:${args.appUserId}`,
		});
	}
	if (
		(args.state.status === "active" || args.state.status === "trialing") &&
		(previousStatus === "in_grace" ||
			previousStatus === "expired" ||
			previousStatus === "canceled")
	) {
		await safeRecordBillingMetricEventForMutation(ctx, {
			...base,
			name: "billing_recovered",
			idempotencyKey: `billing_recovered:${args.householdId}:${args.appUserId}:${args.syncedAt}`,
		});
	}
	if (
		(args.state.status === "in_grace" || args.state.status === "expired") &&
		previousStatus !== args.state.status
	) {
		await safeRecordBillingMetricEventForMutation(ctx, {
			...base,
			name: "subscription_lapsed",
			idempotencyKey: `subscription_lapsed:${args.householdId}:${args.appUserId}:${args.state.status}:${args.syncedAt}`,
		});
	}
	if (
		(args.state.status === "canceled" && previousStatus !== "canceled") ||
		(args.state.willRenew === false && args.previous?.willRenew !== false)
	) {
		await safeRecordBillingMetricEventForMutation(ctx, {
			...base,
			name: "subscription_canceled",
			idempotencyKey: `subscription_canceled:${args.householdId}:${args.appUserId}:${args.syncedAt}`,
		});
	}
}

export const recordProviderSyncFailure = internalMutation({
	args: {
		appUserId: v.string(),
		errorMessage: v.string(),
		failedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const rows = await ctx.db
			.query("householdBillingAccess")
			.withIndex("by_revenueCatAppUserId", (q) =>
				q.eq("revenueCatAppUserId", args.appUserId),
			)
			.take(10);
		for (const row of rows) {
			await ctx.db.patch(row._id, {
				lastProviderSyncFailedAt: args.failedAt,
				lastProviderSyncError: args.errorMessage.slice(0, 500),
			});
			await safeRecordBillingMetricEventForMutation(ctx, {
				householdId: row.householdId,
				userId: row.ownerUserId,
				revenueCatAppUserId: args.appUserId,
				name: "billing_sync_failed",
				source: "revenuecat",
				idempotencyKey: `billing_sync_failed:${row.householdId}:${args.appUserId}:${args.failedAt}`,
				createdAt: args.failedAt,
				metadata: {
					error: args.errorMessage.slice(0, 120),
				},
			});
		}
		return null;
	},
});

export const recordRestoreConflict = internalMutation({
	args: {
		householdId: v.optional(v.id("households")),
		ownerUserId: v.optional(v.id("users")),
		appUserId: v.string(),
		errorMessage: v.string(),
		failedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		if (args.householdId === undefined) return null;
		await safeRecordBillingMetricEventForMutation(ctx, {
			householdId: args.householdId,
			userId: args.ownerUserId,
			revenueCatAppUserId: args.appUserId,
			name: "restore_conflict_detected",
			source: "convex",
			idempotencyKey: `restore_conflict_detected:${args.householdId}:${args.appUserId}:${args.failedAt}`,
			createdAt: args.failedAt,
			metadata: {
				error: args.errorMessage.slice(0, 120),
			},
		});
		return null;
	},
});

function isRestoreLinkedElsewhereError(error: unknown): boolean {
	const message = error instanceof Error ? error.message : String(error);
	const data =
		error instanceof ConvexError
			? asRecord(error.data)
			: asRecord((error as { data?: unknown })?.data);
	return (
		asString(data?.code) === RESTORE_LINKED_ELSEWHERE_CODE ||
		asString(data?.message) === RESTORE_LINKED_ELSEWHERE_MESSAGE ||
		message.includes(RESTORE_LINKED_ELSEWHERE_MESSAGE) ||
		message.includes(RESTORE_LINKED_ELSEWHERE_CODE)
	);
}

async function syncAppUserId(
	ctx: ActionCtx,
	appUserId: string,
	options: {
		preferredHouseholdId?: Id<"households">;
		preferredOwnerUserId?: Id<"users">;
		skipUnentitledAccessInsert?: boolean;
		requireProviderPurchaseKeyForRestore?: boolean;
	} = {},
): Promise<BillingAccess> {
	const nowTs = Date.now();
	try {
		const payload = await fetchRevenueCatCustomerInfo(appUserId);
		const state = deriveProviderState(payload, nowTs);
		return await ctx.runMutation(internal.billing.applyRevenueCatSync, {
			appUserId,
			state,
			syncedAt: nowTs,
			preferredHouseholdId: options.preferredHouseholdId,
			preferredOwnerUserId: options.preferredOwnerUserId,
			skipUnentitledAccessInsert: options.skipUnentitledAccessInsert,
			requireProviderPurchaseKeyForRestore:
				options.requireProviderPurchaseKeyForRestore,
		});
	} catch (error) {
		const errorMessage =
			error instanceof Error ? error.message : "RevenueCat sync failed";
		if (isRestoreLinkedElsewhereError(error)) {
			await ctx.runMutation(internal.billing.recordRestoreConflict, {
				householdId: options.preferredHouseholdId,
				ownerUserId: options.preferredOwnerUserId,
				appUserId,
				errorMessage,
				failedAt: nowTs,
			});
			throw restoreLinkedElsewhereError();
		}
		await ctx.runMutation(internal.billing.recordProviderSyncFailure, {
			appUserId,
			errorMessage,
			failedAt: nowTs,
		});
		throw error;
	}
}

export const listAccessRowsForProviderPurchaseBackfill = internalQuery({
	args: {
		paginationOpts: paginationOptsValidator,
	},
	returns: v.object({
		page: v.array(
			v.object({
				householdId: v.id("households"),
				ownerUserId: v.optional(v.id("users")),
				revenueCatAppUserId: v.optional(v.string()),
				status: billingStatusValidator,
				entitlementActive: v.boolean(),
			}),
		),
		isDone: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, args) => {
		const result = await ctx.db
			.query("householdBillingAccess")
			.paginate(args.paginationOpts);
		return {
			page: result.page.map((row) => ({
				householdId: row.householdId,
				ownerUserId: row.ownerUserId,
				revenueCatAppUserId: row.revenueCatAppUserId,
				status: row.status,
				entitlementActive: row.entitlementActive,
			})),
			isDone: result.isDone,
			continueCursor: result.continueCursor,
		};
	},
});

export const upsertProviderPurchaseLedgerForBackfill = internalMutation({
	args: {
		providerPurchase: providerPurchaseInfoValidator,
		householdId: v.id("households"),
		ownerUserId: v.id("users"),
		appUserId: v.string(),
		status: billingStatusValidator,
		entitlementActive: v.boolean(),
		nowTs: v.number(),
		dryRun: v.optional(v.boolean()),
	},
	returns: v.object({
		result: v.union(
			v.literal("would_insert"),
			v.literal("would_update"),
			v.literal("inserted"),
			v.literal("updated"),
			v.literal("conflict"),
		),
		conflictingHouseholdId: v.optional(v.id("households")),
	}),
	handler: async (ctx, args) => {
		const existing = await getProviderPurchaseRow(
			ctx,
			args.providerPurchase.providerPurchaseKey,
		);
		if (
			existing &&
			args.entitlementActive &&
			isStrictProviderPurchase(args.providerPurchase) &&
			isProviderPurchaseConflict(existing, {
				householdId: args.householdId,
				ownerUserId: args.ownerUserId,
				appUserId: args.appUserId,
			})
		) {
			return {
				result: "conflict" as const,
				conflictingHouseholdId: existing.householdId,
			};
		}
		if (args.dryRun === true) {
			return {
				result: existing
					? ("would_update" as const)
					: ("would_insert" as const),
			};
		}
		await upsertProviderPurchaseLedger(ctx, {
			providerPurchase: args.providerPurchase,
			householdId: args.householdId,
			ownerUserId: args.ownerUserId,
			appUserId: args.appUserId,
			status: args.status,
			entitlementActive: args.entitlementActive,
			nowTs: args.nowTs,
		});
		return { result: existing ? ("updated" as const) : ("inserted" as const) };
	},
});

export const backfillProviderPurchaseLedger = internalAction({
	args: {
		dryRun: v.optional(v.boolean()),
		pageSize: v.optional(v.number()),
	},
	returns: v.object({
		dryRun: v.boolean(),
		scannedAccessRows: v.number(),
		fetchedCustomers: v.number(),
		wouldInsert: v.number(),
		wouldUpdate: v.number(),
		inserted: v.number(),
		updated: v.number(),
		conflicts: v.number(),
		missingProviderPurchaseKey: v.number(),
		skippedMissingCustomer: v.number(),
		skippedMissingOwner: v.number(),
		failedFetches: v.number(),
	}),
	handler: async (ctx, args) => {
		const dryRun = args.dryRun !== false;
		const pageSize = Math.min(Math.max(args.pageSize ?? 50, 1), 100);
		const summary = {
			dryRun,
			scannedAccessRows: 0,
			fetchedCustomers: 0,
			wouldInsert: 0,
			wouldUpdate: 0,
			inserted: 0,
			updated: 0,
			conflicts: 0,
			missingProviderPurchaseKey: 0,
			skippedMissingCustomer: 0,
			skippedMissingOwner: 0,
			failedFetches: 0,
		};
		let cursor: string | null = null;
		let isDone = false;
		while (!isDone) {
			const batch: {
				page: Array<{
					householdId: Id<"households">;
					ownerUserId?: Id<"users">;
					revenueCatAppUserId?: string;
					status: BillingStatus;
					entitlementActive: boolean;
				}>;
				isDone: boolean;
				continueCursor: string;
			} = await ctx.runQuery(
				internal.billing.listAccessRowsForProviderPurchaseBackfill,
				{
					paginationOpts: { numItems: pageSize, cursor },
				},
			);
			for (const row of batch.page) {
				summary.scannedAccessRows += 1;
				if (!row.revenueCatAppUserId) {
					summary.skippedMissingCustomer += 1;
					continue;
				}
				if (!row.ownerUserId) {
					summary.skippedMissingOwner += 1;
					continue;
				}
				try {
					const payload = await fetchRevenueCatCustomerInfo(
						row.revenueCatAppUserId,
					);
					summary.fetchedCustomers += 1;
					const state = deriveProviderState(payload, Date.now());
					if (!state.providerPurchase) {
						summary.missingProviderPurchaseKey += 1;
						continue;
					}
					const result: {
						result:
							| "would_insert"
							| "would_update"
							| "inserted"
							| "updated"
							| "conflict";
					} = await ctx.runMutation(
						internal.billing.upsertProviderPurchaseLedgerForBackfill,
						{
							providerPurchase: state.providerPurchase,
							householdId: row.householdId,
							ownerUserId: row.ownerUserId,
							appUserId: row.revenueCatAppUserId,
							status: state.status,
							entitlementActive: state.entitlementActive,
							nowTs: Date.now(),
							dryRun,
						},
					);
					if (result.result === "would_insert") summary.wouldInsert += 1;
					if (result.result === "would_update") summary.wouldUpdate += 1;
					if (result.result === "inserted") summary.inserted += 1;
					if (result.result === "updated") summary.updated += 1;
					if (result.result === "conflict") summary.conflicts += 1;
				} catch {
					summary.failedFetches += 1;
				}
			}
			cursor = batch.continueCursor;
			isDone = batch.isDone;
		}
		return summary;
	},
});

export const syncCurrentUserBillingState = action({
	args: {
		householdId: v.optional(v.id("households")),
	},
	returns: billingAccessValidator,
	handler: async (ctx, args): Promise<BillingAccess> => {
		const customer: {
			userId: Id<"users">;
			householdId: Id<"households">;
			appUserId: string;
		} = await ctx.runQuery(internal.billing.getCurrentPreparedCustomer, {
			householdId: args.householdId,
		});
		return await syncAppUserId(ctx, customer.appUserId);
	},
});

export const syncCurrentUserRestoredBillingState = action({
	args: {
		householdId: v.optional(v.id("households")),
	},
	returns: billingAccessValidator,
	handler: async (ctx, args): Promise<BillingAccess> => {
		const customer: {
			userId: Id<"users">;
			householdId: Id<"households">;
			appUserId: string;
		} = await ctx.runMutation(internal.billing.ensureCurrentRestoreCustomer, {
			householdId: args.householdId,
		});
		return await syncAppUserId(ctx, customer.appUserId, {
			preferredHouseholdId: customer.householdId,
			preferredOwnerUserId: customer.userId,
			skipUnentitledAccessInsert: true,
			requireProviderPurchaseKeyForRestore: true,
		});
	},
});

export const syncByAppUserId = internalAction({
	args: {
		appUserId: v.string(),
	},
	returns: billingAccessValidator,
	handler: async (ctx, args) => await syncAppUserId(ctx, args.appUserId),
});

function isRevenueCatRefundEvent(args: {
	type: string;
	cancelReason?: string;
}): boolean {
	return (
		args.type.toLowerCase().includes("refund") ||
		args.cancelReason === "CUSTOMER_SUPPORT"
	);
}

async function recordRevenueCatRefundMetric(
	ctx: MutationCtx,
	args: {
		eventId: string;
		type: string;
		appUserId: string;
		cancelReason?: string;
		receivedAt: number;
	},
) {
	const accessRows = await ctx.db
		.query("householdBillingAccess")
		.withIndex("by_revenueCatAppUserId", (q) =>
			q.eq("revenueCatAppUserId", args.appUserId),
		)
		.take(10);
	for (const row of accessRows) {
		await safeRecordBillingMetricEventForMutation(ctx, {
			householdId: row.householdId,
			userId: row.ownerUserId,
			revenueCatAppUserId: args.appUserId,
			name: "refund_recorded",
			source: "revenuecat",
			idempotencyKey: `refund_recorded:${args.eventId}:${row.householdId}`,
			createdAt: args.receivedAt,
			metadata: {
				revenueCatEventType: args.type,
				...(args.cancelReason
					? { revenueCatCancelReason: args.cancelReason }
					: {}),
			},
		});
	}
}

export const recordWebhookEventReceipt = internalMutation({
	args: {
		eventId: v.string(),
		type: v.string(),
		appUserId: v.optional(v.string()),
		cancelReason: v.optional(v.string()),
		receivedAt: v.number(),
	},
	returns: v.object({ duplicate: v.boolean(), processed: v.boolean() }),
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("billingWebhookEvents")
			.withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
			.unique();
		if (existing) {
			if (args.cancelReason && existing.cancelReason !== args.cancelReason) {
				await ctx.db.patch(existing._id, { cancelReason: args.cancelReason });
			}
			if (args.appUserId && isRevenueCatRefundEvent(args)) {
				await recordRevenueCatRefundMetric(ctx, {
					eventId: args.eventId,
					type: args.type,
					appUserId: args.appUserId,
					cancelReason: args.cancelReason,
					receivedAt: args.receivedAt,
				});
			}
			return {
				duplicate: true,
				processed: existing.processedAt !== undefined,
			};
		}
		await ctx.db.insert("billingWebhookEvents", {
			eventId: args.eventId,
			type: args.type,
			appUserId: args.appUserId,
			cancelReason: args.cancelReason,
			receivedAt: args.receivedAt,
		});
		if (args.appUserId && isRevenueCatRefundEvent(args)) {
			await recordRevenueCatRefundMetric(ctx, {
				eventId: args.eventId,
				type: args.type,
				appUserId: args.appUserId,
				cancelReason: args.cancelReason,
				receivedAt: args.receivedAt,
			});
		}
		return { duplicate: false, processed: false };
	},
});

export const markWebhookEventProcessed = internalMutation({
	args: {
		eventId: v.string(),
		processedAt: v.number(),
	},
	returns: v.boolean(),
	handler: async (ctx, args) => {
		const event = await ctx.db
			.query("billingWebhookEvents")
			.withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
			.unique();
		if (!event || event.processedAt !== undefined) return false;
		await ctx.db.patch(event._id, { processedAt: args.processedAt });
		return true;
	},
});
