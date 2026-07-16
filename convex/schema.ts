import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { actionabilityValidator } from "./lib/actionability";

const { users: _authUsers, ...authOnlyTables } = authTables;

const householdMemberRole = v.union(v.literal("owner"), v.literal("member"));
const householdMemberStatus = v.union(
	v.literal("active"),
	v.literal("inactive"),
);
const dateFormatPreference = v.union(
	v.literal("month_day"),
	v.literal("day_month"),
);
const sourceKind = v.union(
	v.literal("forwardingEmail"),
	v.literal("outlook"),
	v.literal("manual"),
);
const sourceStatus = v.union(
	v.literal("active"),
	v.literal("paused"),
	v.literal("error"),
);
const sourceIngestionMode = v.union(
	v.literal("inbox"),
	v.literal("label"),
	v.literal("mailbox"),
);
const usageCap = v.union(v.literal("unlimited"), v.number());
const metaConversionEventName = v.literal("CompleteRegistration");
const metaConversionEventStatus = v.union(
	v.literal("reserved"),
	v.literal("sending"),
	v.literal("sent"),
	v.literal("failed"),
);
const messageStatus = v.union(
	v.literal("received"),
	v.literal("processed"),
	v.literal("needsReview"),
	v.literal("archived"),
	v.literal("capped"),
	// Stored but intentionally not processed: the household is in read-only mode
	// (billing enforced, no active entitlement) so we persist the email body but
	// skip extraction. Distinct from "capped", which is the post-reservation
	// numeric-cap path. Drained by reingest once the household subscribes.
	v.literal("withheld"),
	v.literal("error"),
);
const gmailForwardingVerificationStatus = v.union(
	v.literal("link"),
	v.literal("code"),
	v.literal("emailOnly"),
);
const extractionRunStatus = v.union(
	v.literal("running"),
	v.literal("completed"),
	v.literal("failed"),
);
const extractionRunTrigger = v.literal("manualReprocess");
const extractionRunFailureCode = v.union(
	v.literal("provider_failed"),
	v.literal("parse_failed"),
	v.literal("timeout"),
	v.literal("stale_timeout"),
);
const aiUsageKind = v.union(
	v.literal("emailExtraction"),
	v.literal("nlCreate"),
	v.literal("chatTurn"),
);
const aiUsageReservationStatus = v.union(
	v.literal("reserved"),
	v.literal("counted"),
	v.literal("released"),
);
const billingPlan = v.union(
	v.literal("household"),
	v.literal("comp"),
	v.literal("none"),
);
const billingStatus = v.union(
	v.literal("trialing"),
	v.literal("active"),
	v.literal("in_grace"),
	v.literal("expired"),
	v.literal("canceled"),
	v.literal("none"),
);
const billingSource = v.union(
	v.literal("revenuecat"),
	v.literal("manual_comp"),
);
const billingTrialClaimState = v.union(
	v.literal("reserved"),
	v.literal("started"),
	v.literal("converted"),
	v.literal("expired"),
	v.literal("canceled"),
);
const billingMetricEventName = v.union(
	v.literal("checkout_prepared"),
	v.literal("forwarding_activated"),
	v.literal("first_email_received"),
	v.literal("first_useful_email_processed"),
	v.literal("first_suggestion_accepted"),
	v.literal("unpaid_inbound_skipped"),
	v.literal("trial_started"),
	v.literal("trial_converted"),
	v.literal("billing_recovered"),
	v.literal("subscription_lapsed"),
	v.literal("subscription_canceled"),
	v.literal("billing_sync_failed"),
	v.literal("restore_conflict_detected"),
	v.literal("refund_recorded"),
);
const billingMetricEventSource = v.union(
	v.literal("convex"),
	v.literal("revenuecat"),
);
const billingCostFeature = v.union(
	v.literal("email_extraction"),
	v.literal("attachment_extraction"),
	v.literal("quickcreate_parse"),
	v.literal("assistant_chat"),
);
const billingMetricValue = v.union(v.string(), v.number(), v.boolean());
const assistantProposalKind = v.union(
	v.literal("createItems"),
	v.literal("updateItem"),
	v.literal("setStatus"),
	v.literal("assign"),
	v.literal("dismiss"),
	v.literal("bulkItemAction"),
	v.literal("restoreItems"),
);
const assistantProposalStatus = v.union(
	v.literal("pending"),
	v.literal("applied"),
	v.literal("rejected"),
	v.literal("expired"),
	v.literal("superseded"),
);
const attachmentExtractionStatus = v.union(
	v.literal("pending"),
	v.literal("processing"),
	v.literal("completed"),
	v.literal("skipped"),
	v.literal("capped"),
	v.literal("failed"),
);
const attachmentExtractionSkipReason = v.union(
	v.literal("unsupported_type"),
	v.literal("likely_inline_asset"),
	v.literal("too_large"),
	v.literal("image_cap_exhausted"),
	v.literal("fetch_failed"),
	v.literal("provider_failed"),
	v.literal("other"),
);
const noExtractionReason = v.union(
	v.literal("no_relevance_found"),
	v.literal("no_actionable_items_found"),
	v.literal("insufficient_content"),
	v.literal("unclear_or_ambiguous"),
	v.literal("no_candidates_found"),
	v.literal("other"),
);
const extractionCandidateStatus = v.union(
	v.literal("pendingReview"),
	v.literal("promoted"),
	v.literal("dismissed"),
);
const extractionCandidateEvidenceSource = v.union(
	v.literal("body"),
	v.literal("attachment"),
);
const itemStatus = v.union(
	v.literal("new"),
	v.literal("active"),
	v.literal("done"),
	v.literal("dismissed"),
);
const itemType = v.union(
	v.literal("task"),
	v.literal("event"),
	v.literal("deadline"),
	v.literal("payment"),
	v.literal("form"),
	v.literal("pickup"),
	v.literal("bring"),
	v.literal("other"),
);
const itemOrigin = v.union(v.literal("ai"), v.literal("manual"));
const itemCreatedVia = v.union(
	v.literal("emailExtraction"),
	v.literal("nlQuickCreate"),
	v.literal("assistant"),
	v.literal("manual"),
);
const itemChangeState = v.union(
	v.literal("none"),
	v.literal("updated"),
	v.literal("superseded"),
);
const itemSeriesStatus = v.union(
	v.literal("active"),
	v.literal("ended"),
	v.literal("deleted"),
);
const itemSeriesFrequency = v.union(
	v.literal("daily"),
	v.literal("weekly"),
	v.literal("monthly"),
	v.literal("yearly"),
);
const itemSeriesTimingKind = v.union(
	v.literal("due"),
	v.literal("start"),
	v.literal("range"),
);
const itemEventType = v.union(
	v.literal("created"),
	v.literal("extracted"),
	v.literal("edited"),
	v.literal("assigned"),
	v.literal("statusChanged"),
	v.literal("dueDateChanged"),
	v.literal("snoozed"),
	v.literal("completed"),
	v.literal("reopened"),
	v.literal("dismissed"),
	v.literal("sourceUpdated"),
);
const inviteStatus = v.union(
	v.literal("pending"),
	v.literal("accepted"),
	v.literal("expired"),
	v.literal("revoked"),
);
const forwardingFilterOnboardingStatus = v.union(
	v.literal("confirmed"),
	v.literal("skipped"),
);
const notificationType = v.union(
	v.literal("invite"),
	v.literal("welcome"),
	v.literal("inviteAccepted"),
	// Legacy only. New review-alert emails are disabled in notifications.ts.
	v.literal("reviewAlert"),
	v.literal("ingestionReceipt"),
	v.literal("previewReceipt"),
	v.literal("onboardingRecovery"),
	v.literal("assignmentAlert"),
	v.literal("dueReminder"),
	v.literal("weeklyDigest"),
	v.literal("testPush"),
);
const notificationStatus = v.union(
	v.literal("pending"),
	v.literal("coalescing"),
	v.literal("ready"),
	v.literal("sent"),
	v.literal("canceled"),
	v.literal("failed"),
);
const notificationCanceledReason = v.union(
	v.literal("actorSuppressed"),
	v.literal("killSwitch"),
	v.literal("noEligibleRecipients"),
	v.literal("emailDisabled"),
	v.literal("recipientUnsubscribed"),
	v.literal("renderFailed"),
	v.literal("sendFailed"),
);
const notificationChannel = v.union(v.literal("email"), v.literal("push"));
const notificationDeliveryStatus = v.union(
	v.literal("queued"),
	v.literal("sent"),
	v.literal("failed"),
	v.literal("skipped"),
);
const pushDevicePlatform = v.union(
	v.literal("ios"),
	v.literal("android"),
	v.literal("unknown"),
);
const inboundEmailSkipReason = v.union(
	v.literal("solenne_sender"),
	v.literal("billing_blocked"),
);

const notificationMetadata = v.object({
	acceptUrl: v.optional(v.string()),
	appUrl: v.optional(v.string()),
	candidateIds: v.optional(v.array(v.id("extractionCandidates"))),
	candidateTitles: v.optional(v.array(v.string())),
	dueReminderKind: v.optional(
		v.union(
			v.literal("dueTomorrow"),
			v.literal("dueToday"),
			v.literal("overdue"),
			v.literal("summary"),
		),
	),
	email: v.optional(v.string()),
	firstName: v.optional(v.string()),
	forwardingAddress: v.optional(v.string()),
	householdName: v.optional(v.string()),
	inviterName: v.optional(v.string()),
	itemIds: v.optional(v.array(v.id("items"))),
	itemTitle: v.optional(v.string()),
	itemTitles: v.optional(v.array(v.string())),
	messageSubjects: v.optional(v.array(v.string())),
	outcome: v.optional(v.union(v.literal("noCandidates"), v.literal("failed"))),
	recipientName: v.optional(v.string()),
	reviewCount: v.optional(v.number()),
	totalCount: v.optional(v.number()),
});

export default defineSchema({
	users: defineTable({
		name: v.optional(v.string()),
		image: v.optional(v.string()),
		email: v.optional(v.string()),
		emailVerificationTime: v.optional(v.number()),
		phone: v.optional(v.string()),
		phoneVerificationTime: v.optional(v.number()),
		isAnonymous: v.optional(v.boolean()),
		tokenIdentifier: v.optional(v.string()),
		defaultHouseholdId: v.optional(v.id("households")),
		forwardingFilterOnboardingStatus: v.optional(
			forwardingFilterOnboardingStatus,
		),
		forwardingFilterOnboardingCompletedAt: v.optional(v.number()),
		onboardingCompletedAt: v.optional(v.number()),
		lastSeenAt: v.optional(v.number()),
		createdAt: v.optional(v.number()),
		updatedAt: v.optional(v.number()),
		betaFeedbackSubmittedAt: v.optional(v.number()),
		betaFeedbackSnoozedUntil: v.optional(v.number()),
		betaFeedbackDismissCount: v.optional(v.number()),
		productTourCompletedAt: v.optional(v.number()),
		productTourSkippedAt: v.optional(v.number()),
		firstCandidateBannerSeenAt: v.optional(v.number()),
		mobileIntroSeenAt: v.optional(v.number()),
		// Latched at first mobile onboarding entry for brand-new users; undefined means legacy flow.
		mobileOnboardingCohort: v.optional(v.literal("v2")),
		activationChecklistDismissedAt: v.optional(v.number()),
		mobileTipApproveSeenAt: v.optional(v.number()),
		mobileTipCalendarSeenAt: v.optional(v.number()),
		mobilePushPromptedAt: v.optional(v.number()),
		onboardingPaywallSeenAt: v.optional(v.number()),
		// One-way latch: set the first time the *mobile* onboarding flow resolves to
		// "complete" for this user, by any path. Once set, getMobileOnboardingState
		// never re-evaluates the (reversible) billing state for the paywall step, so
		// a later subscription lapse can't pull the user back into onboarding.
		// Distinct from onboardingCompletedAt, which fires earlier (at the forwarding
		// step) and gates the web product tour / beta-feedback eligibility.
		mobileOnboardingCompletedAt: v.optional(v.number()),
		// Count of email-extraction candidates this user has approved *from mobile*.
		// Incremented only by the mobile approval path (recordMobileEmailApproval),
		// never by web approvals, so it gates the mobile-only rating prompt.
		mobileEmailExtractionApprovalCount: v.optional(v.number()),
		// One-way latch: set the first time we fire the native review prompt for this
		// user. Once set, the contextual prompt never fires again on any device.
		mobileRatingPromptRequestedAt: v.optional(v.number()),
		accountDeletionRequestedAt: v.optional(v.number()),
		accountDeletionScheduledAt: v.optional(v.number()),
	})
		.index("email", ["email"])
		.index("phone", ["phone"])
		.index("by_tokenIdentifier", ["tokenIdentifier"]),

	metaConversionEvents: defineTable({
		userId: v.id("users"),
		eventName: metaConversionEventName,
		eventId: v.string(),
		status: metaConversionEventStatus,
		attempts: v.number(),
		createdAt: v.number(),
		updatedAt: v.number(),
		sentAt: v.optional(v.number()),
		failedAt: v.optional(v.number()),
		lastError: v.optional(v.string()),
	})
		.index("by_userId_and_eventName", ["userId", "eventName"])
		.index("by_eventId", ["eventId"]),

	betaFeedback: defineTable({
		userId: v.id("users"),
		rating: v.number(),
		comment: v.optional(v.string()),
		submittedAt: v.number(),
	}).index("by_userId", ["userId"]),

	...authOnlyTables,

	waitlist: defineTable({
		email: v.string(),
		submittedAt: v.number(),
		hookVariant: v.optional(v.string()),
	}).index("by_email", ["email"]),

	households: defineTable({
		name: v.string(),
		createdBy: v.id("users"),
		timezone: v.string(),
		dateFormatPreference: v.optional(dateFormatPreference),
		emailProcessingCap: v.optional(usageCap),
		imageProcessingCap: v.optional(usageCap),
		aiUsageCap: v.optional(usageCap),
		// Free pre-trial preview for v2-cohort creators. Attempts count cost-bearing
		// extractions (max 3); succeededAt latches after the first run that persists
		// at least one candidate; messageId points to the latest preview message and
		// drives the onboarding waiting screen across retry attempts.
		previewExtractionAttempts: v.optional(v.number()),
		previewExtractionSucceededAt: v.optional(v.number()),
		previewExtractionMessageId: v.optional(v.id("messages")),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_createdBy", ["createdBy"]),

	kids: defineTable({
		householdId: v.id("households"),
		name: v.string(),
		// Nicknames used for extraction matching (e.g. "Ollie" for "Oliver").
		aliases: v.optional(v.array(v.string())),
		// Token from the fixed KID_COLOR_TOKENS palette (e.g. "coral"), never a
		// raw hex, so the palette can be tuned without a migration.
		color: v.string(),
		// Kids are archived, never hard-deleted, so historical items keep
		// resolving their kidId.
		archivedAt: v.optional(v.number()),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_householdId", ["householdId"]),

	householdMembers: defineTable({
		householdId: v.id("households"),
		userId: v.id("users"),
		userName: v.optional(v.string()),
		userEmail: v.optional(v.string()),
		role: householdMemberRole,
		status: householdMemberStatus,
		createdAt: v.number(),
		joinedAt: v.number(),
	})
		.index("by_householdId", ["householdId"])
		.index("by_userId", ["userId"])
		.index("by_householdId_and_userId", ["householdId", "userId"])
		.index("by_householdId_and_status", ["householdId", "status"]),

	billingCustomers: defineTable({
		userId: v.id("users"),
		revenueCatAppUserId: v.string(),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_userId", ["userId"])
		.index("by_revenueCatAppUserId", ["revenueCatAppUserId"]),

	billingProviderPurchases: defineTable({
		providerPurchaseKey: v.string(),
		store: v.string(),
		storeTransactionId: v.string(),
		productIdentifier: v.optional(v.string()),
		isSandbox: v.optional(v.boolean()),
		ownershipType: v.optional(v.string()),
		householdId: v.id("households"),
		ownerUserId: v.id("users"),
		revenueCatAppUserId: v.string(),
		status: billingStatus,
		entitlementActive: v.boolean(),
		firstSeenAt: v.number(),
		lastSeenAt: v.number(),
	})
		.index("by_providerPurchaseKey", ["providerPurchaseKey"])
		.index("by_householdId", ["householdId"])
		.index("by_revenueCatAppUserId", ["revenueCatAppUserId"]),

	householdBillingAccess: defineTable({
		householdId: v.id("households"),
		plan: billingPlan,
		status: billingStatus,
		source: billingSource,
		entitlementActive: v.boolean(),
		ownerUserId: v.optional(v.id("users")),
		revenueCatAppUserId: v.optional(v.string()),
		trialEndsAt: v.optional(v.number()),
		currentPeriodEnd: v.optional(v.number()),
		willRenew: v.optional(v.boolean()),
		billingPeriod: v.optional(
			v.union(v.literal("monthly"), v.literal("annual")),
		),
		managedVia: v.optional(v.union(v.literal("app_store"), v.literal("web"))),
		managementUrl: v.optional(v.string()),
		// Stripe customer id (`cus_…`) for web subscribers, resolved on demand and
		// cached so we can mint no-login billing-portal sessions. Preserved across
		// webhook syncs because `upsertAccessRow` patches (merges) the row.
		stripeCustomerId: v.optional(v.string()),
		lastSyncedAt: v.number(),
		lastKnownGoodActive: v.boolean(),
		lastKnownGoodAt: v.optional(v.number()),
		lastProviderSyncFailedAt: v.optional(v.number()),
		lastProviderSyncError: v.optional(v.string()),
	})
		.index("by_householdId", ["householdId"])
		.index("by_revenueCatAppUserId", ["revenueCatAppUserId"]),

	billingWebhookEvents: defineTable({
		eventId: v.string(),
		type: v.string(),
		appUserId: v.optional(v.string()),
		cancelReason: v.optional(v.string()),
		receivedAt: v.number(),
		processedAt: v.optional(v.number()),
	})
		.index("by_eventId", ["eventId"])
		.index("by_appUserId", ["appUserId"]),

	billingTrialClaims: defineTable({
		householdId: v.id("households"),
		ownerUserId: v.id("users"),
		revenueCatAppUserId: v.optional(v.string()),
		state: billingTrialClaimState,
		reservedAt: v.number(),
		expiresAt: v.optional(v.number()),
		updatedAt: v.optional(v.number()),
	})
		.index("by_householdId", ["householdId"])
		.index("by_ownerUserId", ["ownerUserId"])
		.index("by_revenueCatAppUserId", ["revenueCatAppUserId"]),

	billingManualGrants: defineTable({
		householdId: v.id("households"),
		grantedByUserId: v.id("users"),
		reason: v.string(),
		createdAt: v.number(),
	}).index("by_householdId", ["householdId"]),

	billingMetricEvents: defineTable({
		householdId: v.id("households"),
		userId: v.optional(v.id("users")),
		revenueCatAppUserId: v.optional(v.string()),
		name: billingMetricEventName,
		source: billingMetricEventSource,
		period: v.string(),
		idempotencyKey: v.string(),
		value: v.optional(v.number()),
		metadata: v.optional(v.record(v.string(), billingMetricValue)),
		createdAt: v.number(),
	})
		.index("by_idempotencyKey", ["idempotencyKey"])
		.index("by_householdId_and_name", ["householdId", "name"])
		.index("by_householdId_and_period", ["householdId", "period"])
		.index("by_period_and_name", ["period", "name"]),

	billingCostEvents: defineTable({
		householdId: v.id("households"),
		period: v.string(),
		feature: billingCostFeature,
		provider: v.string(),
		model: v.string(),
		inputTokens: v.optional(v.number()),
		outputTokens: v.optional(v.number()),
		totalCostUsd: v.number(),
		idempotencyKey: v.string(),
		createdAt: v.number(),
	})
		.index("by_idempotencyKey", ["idempotencyKey"])
		.index("by_householdId_and_period", ["householdId", "period"])
		.index("by_period_and_feature", ["period", "feature"]),

	billingMetricsSnapshots: defineTable({
		householdId: v.id("households"),
		period: v.string(),
		plan: billingPlan,
		status: billingStatus,
		source: billingSource,
		entitlementActive: v.boolean(),
		emailProcessedCount: v.number(),
		imageProcessedCount: v.number(),
		aiRequestCount: v.number(),
		providerCostUsd: v.number(),
		estimatedMonthlyRevenueUsd: v.number(),
		estimatedGrossMarginUsd: v.number(),
		checkoutPreparedCount: v.number(),
		trialStartedCount: v.number(),
		trialConvertedCount: v.number(),
		unpaidInboundSkipCount: v.number(),
		supportSignalCount: v.number(),
		forwardingActivatedAt: v.optional(v.number()),
		firstEmailReceivedAt: v.optional(v.number()),
		firstUsefulEmailProcessedAt: v.optional(v.number()),
		firstSuggestionAcceptedAt: v.optional(v.number()),
		trialStartedAt: v.optional(v.number()),
		trialStartWeek: v.optional(v.string()),
		updatedAt: v.number(),
	})
		.index("by_householdId_and_period", ["householdId", "period"])
		.index("by_period_and_status", ["period", "status"]),

	sources: defineTable({
		householdId: v.id("households"),
		kind: sourceKind,
		status: sourceStatus,
		label: v.optional(v.string()),
		connectionEmail: v.optional(v.string()),
		forwardingAddress: v.optional(v.string()),
		externalAccountId: v.optional(v.string()),
		ingestionMode: v.optional(sourceIngestionMode),
		ingestionLabelId: v.optional(v.string()),
		lastSyncedAt: v.optional(v.number()),
		lastReceivedAt: v.optional(v.number()),
		watchExpirationAt: v.optional(v.number()),
		lastError: v.optional(v.string()),
		lastErrorAt: v.optional(v.number()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_householdId", ["householdId"])
		.index("by_householdId_and_kind", ["householdId", "kind"])
		.index("by_householdId_and_status", ["householdId", "status"])
		.index("by_kind_and_externalAccountId", ["kind", "externalAccountId"])
		.index("by_kind_and_forwardingAddress", ["kind", "forwardingAddress"]),

	messageExtractionRuns: defineTable({
		messageId: v.id("messages"),
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		// Optional manual-run metadata keeps all historical automatic rows valid.
		trigger: v.optional(extractionRunTrigger),
		actorUserId: v.optional(v.id("users")),
		requestId: v.optional(v.string()),
		baseRunId: v.optional(v.id("messageExtractionRuns")),
		guidanceHash: v.optional(v.string()),
		requestFlagId: v.optional(v.id("extractionFlags")),
		provider: v.string(),
		model: v.string(),
		promptVersion: v.string(),
		inputHash: v.string(),
		status: extractionRunStatus,
		errorMessage: v.optional(v.string()),
		failureCode: v.optional(extractionRunFailureCode),
		noExtractionReason: v.optional(noExtractionReason),
		startedAt: v.number(),
		finishedAt: v.optional(v.number()),
		candidateCount: v.number(),
	})
		.index("by_messageId", ["messageId"])
		.index("by_messageId_and_status_and_startedAt", [
			"messageId",
			"status",
			"startedAt",
		])
		.index("by_messageId_and_actorUserId_and_requestId", [
			"messageId",
			"actorUserId",
			"requestId",
		])
		.index("by_messageId_and_trigger_and_startedAt", [
			"messageId",
			"trigger",
			"startedAt",
		])
		.index("by_householdId", ["householdId"]),

	quickCreateRuns: defineTable({
		householdId: v.id("households"),
		actorUserId: v.id("users"),
		requestId: v.string(),
		provider: v.string(),
		model: v.string(),
		promptVersion: v.string(),
		inputHash: v.string(),
		status: extractionRunStatus,
		draftCount: v.number(),
		errorMessage: v.optional(v.string()),
		startedAt: v.number(),
		finishedAt: v.optional(v.number()),
	})
		.index("by_householdId", ["householdId"])
		.index("by_householdId_and_actorUserId_and_requestId", [
			"householdId",
			"actorUserId",
			"requestId",
		]),

	messages: defineTable({
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		status: messageStatus,
		subject: v.optional(v.string()),
		fromName: v.optional(v.string()),
		fromAddress: v.optional(v.string()),
		replyToAddress: v.optional(v.string()),
		toAddresses: v.optional(v.array(v.string())),
		ccAddresses: v.optional(v.array(v.string())),
		externalMessageId: v.optional(v.string()),
		externalThreadId: v.optional(v.string()),
		snippet: v.optional(v.string()),
		// Keep message content normalized and bounded in Convex; full raw MIME belongs
		// in storage and is referenced by rawMimeStorageId when needed.
		normalizedText: v.optional(v.string()),
		normalizedHtml: v.optional(v.string()),
		contentTruncated: v.boolean(),
		attachmentDescriptors: v.optional(
			v.array(
				v.object({
					providerAttachmentId: v.string(),
					filename: v.optional(v.string()),
					contentType: v.optional(v.string()),
					contentDisposition: v.optional(v.string()),
					contentId: v.optional(v.string()),
				}),
			),
		),
		rawMimeStorageId: v.optional(v.id("_storage")),
		hasAttachments: v.boolean(),
		attachmentCount: v.number(),
		sentAt: v.optional(v.number()),
		sentAtOffsetMinutes: v.optional(v.number()),
		receivedAt: v.number(),
		receivedAtOffsetMinutes: v.optional(v.number()),
		processedAt: v.optional(v.number()),
		usagePeriod: v.optional(v.string()),
		usageReservedAt: v.optional(v.number()),
		usageCountedAt: v.optional(v.number()),
		previewExtraction: v.optional(v.boolean()),
	})
		.index("by_householdId", ["householdId"])
		.index("by_householdId_and_status", ["householdId", "status"])
		.index("by_householdId_and_status_and_usagePeriod", [
			"householdId",
			"status",
			"usagePeriod",
		])
		.index("by_householdId_and_receivedAt", ["householdId", "receivedAt"])
		.index("by_sourceId", ["sourceId"])
		.index("by_sourceId_and_receivedAt", ["sourceId", "receivedAt"])
		.index("by_sourceId_and_externalThreadId", ["sourceId", "externalThreadId"])
		.index("by_sourceId_and_externalMessageId", [
			"sourceId",
			"externalMessageId",
		]),

	householdEmailUsage: defineTable({
		householdId: v.id("households"),
		period: v.string(),
		completedCount: v.number(),
		reservedCount: v.number(),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_householdId_and_period", ["householdId", "period"]),

	householdAiUsage: defineTable({
		householdId: v.id("households"),
		period: v.string(),
		completedUnits: v.number(),
		reservedUnits: v.number(),
		emailExtractionCompletedUnits: v.optional(v.number()),
		emailExtractionReservedUnits: v.optional(v.number()),
		aiRequestCompletedUnits: v.optional(v.number()),
		aiRequestReservedUnits: v.optional(v.number()),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_householdId_and_period", ["householdId", "period"]),

	aiUsageReservations: defineTable({
		opKey: v.string(),
		householdId: v.id("households"),
		period: v.string(),
		kind: aiUsageKind,
		units: v.number(),
		status: aiUsageReservationStatus,
		reservedAt: v.number(),
		countedAt: v.optional(v.number()),
		releasedAt: v.optional(v.number()),
	})
		.index("by_opKey", ["opKey"])
		.index("by_householdId_and_period", ["householdId", "period"])
		.index("by_householdId_and_status", ["householdId", "status"]),

	aiUsageEvents: defineTable({
		householdId: v.id("households"),
		opKey: v.optional(v.string()),
		kind: aiUsageKind,
		provider: v.optional(v.string()),
		model: v.optional(v.string()),
		inputTokens: v.optional(v.number()),
		outputTokens: v.optional(v.number()),
		totalTokens: v.optional(v.number()),
		units: v.optional(v.number()),
		createdAt: v.number(),
	}).index("by_householdId", ["householdId"]),

	assistantThreads: defineTable({
		componentThreadId: v.string(),
		userId: v.id("users"),
		householdId: v.id("households"),
		title: v.optional(v.string()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_componentThreadId", ["componentThreadId"])
		.index("by_userId", ["userId"])
		.index("by_householdId", ["householdId"])
		.index("by_userId_and_householdId", ["userId", "householdId"]),

	assistantProposals: defineTable({
		threadId: v.id("assistantThreads"),
		componentThreadId: v.string(),
		componentMessageId: v.string(),
		toolCallId: v.string(),
		householdId: v.id("households"),
		actorUserId: v.id("users"),
		kind: assistantProposalKind,
		payload: v.any(),
		diff: v.optional(v.any()),
		targetItemId: v.optional(v.id("items")),
		status: assistantProposalStatus,
		expiresAt: v.number(),
		createdAt: v.number(),
		appliedAt: v.optional(v.number()),
		rejectedAt: v.optional(v.number()),
		expiredAt: v.optional(v.number()),
		resultItemIds: v.optional(v.array(v.id("items"))),
	})
		.index("by_threadId", ["threadId"])
		.index("by_threadId_and_status_and_expiresAt", [
			"threadId",
			"status",
			"expiresAt",
		])
		.index("by_householdId_and_status", ["householdId", "status"])
		.index("by_actorUserId", ["actorUserId"])
		.index("by_status_and_expiresAt", ["status", "expiresAt"]),

	assistantTurns: defineTable({
		threadId: v.id("assistantThreads"),
		userId: v.id("users"),
		householdId: v.id("households"),
		requestId: v.string(),
		status: v.optional(
			v.union(
				v.literal("in_progress"),
				v.literal("completed"),
				v.literal("failed"),
			),
		),
		text: v.optional(v.string()),
		messageId: v.optional(v.union(v.string(), v.null())),
		failureCode: v.optional(v.string()),
		createdAt: v.number(),
		updatedAt: v.optional(v.number()),
		completedAt: v.optional(v.number()),
		failedAt: v.optional(v.number()),
	})
		.index("by_threadId_and_requestId", ["threadId", "requestId"])
		.index("by_userId", ["userId"])
		.index("by_householdId", ["householdId"]),

	householdImageUsage: defineTable({
		householdId: v.id("households"),
		period: v.string(),
		completedCount: v.number(),
		reservedCount: v.number(),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_householdId_and_period", ["householdId", "period"]),

	messageAttachmentExtractions: defineTable({
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		messageId: v.id("messages"),
		providerAttachmentId: v.string(),
		filename: v.optional(v.string()),
		contentType: v.optional(v.string()),
		contentDisposition: v.optional(v.string()),
		contentId: v.optional(v.string()),
		byteSize: v.optional(v.number()),
		status: attachmentExtractionStatus,
		skipReason: v.optional(attachmentExtractionSkipReason),
		provider: v.optional(v.string()),
		model: v.optional(v.string()),
		inputHash: v.optional(v.string()),
		extractedText: v.optional(v.string()),
		summary: v.optional(v.string()),
		confidenceScore: v.optional(v.number()),
		errorMessage: v.optional(v.string()),
		startedAt: v.optional(v.number()),
		finishedAt: v.optional(v.number()),
		usagePeriod: v.optional(v.string()),
		usageReservedAt: v.optional(v.number()),
		usageCountedAt: v.optional(v.number()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_messageId", ["messageId"])
		.index("by_householdId_and_status", ["householdId", "status"])
		.index("by_messageId_and_providerAttachmentId", [
			"messageId",
			"providerAttachmentId",
		]),

	gmailForwardingVerifications: defineTable({
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		messageId: v.id("messages"),
		status: gmailForwardingVerificationStatus,
		subject: v.optional(v.string()),
		fromAddress: v.optional(v.string()),
		confirmationUrl: v.optional(v.string()),
		confirmationCode: v.optional(v.string()),
		parseFailureReason: v.optional(v.string()),
		receivedAt: v.number(),
		detectedAt: v.number(),
		parseVersion: v.number(),
	})
		.index("by_householdId", ["householdId"])
		.index("by_sourceId_and_receivedAt", ["sourceId", "receivedAt"])
		.index("by_messageId", ["messageId"]),

	extractionCandidates: defineTable({
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		messageId: v.id("messages"),
		runId: v.id("messageExtractionRuns"),
		status: extractionCandidateStatus,
		// Optional during the rollout so existing documents remain schema-valid.
		actionability: v.optional(actionabilityValidator),
		itemType,
		title: v.string(),
		summary: v.optional(v.string()),
		location: v.optional(v.string()),
		dueAt: v.optional(v.number()),
		startAt: v.optional(v.number()),
		endAt: v.optional(v.number()),
		allDay: v.optional(v.boolean()),
		confidenceScore: v.optional(v.number()),
		requiresReview: v.boolean(),
		evidenceText: v.optional(v.string()),
		evidenceSource: v.optional(extractionCandidateEvidenceSource),
		attachmentFilename: v.optional(v.string()),
		// Optional during the rollout so existing documents remain schema-valid.
		kidId: v.optional(v.id("kids")),
		sourceFingerprint: v.string(),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_messageId", ["messageId"])
		.index("by_messageId_and_sourceFingerprint", [
			"messageId",
			"sourceFingerprint",
		])
		.index("by_runId", ["runId"])
		.index("by_householdId_and_status", ["householdId", "status"]),

	extractionFlags: defineTable({
		householdId: v.id("households"),
		// Present when the user is flagging a specific extracted candidate.
		// Absent when the flag is "we missed something" feedback on a run/message
		// that produced no candidates the user agrees with.
		candidateId: v.optional(v.id("extractionCandidates")),
		messageId: v.optional(v.id("messages")),
		runId: v.optional(v.id("messageExtractionRuns")),
		actorUserId: v.optional(v.id("users")),
		category: v.optional(v.string()),
		comment: v.optional(v.string()),
		createdAt: v.number(),
	})
		.index("by_candidateId", ["candidateId"])
		.index("by_messageId", ["messageId"])
		.index("by_runId", ["runId"])
		.index("by_householdId", ["householdId"]),

	items: defineTable({
		householdId: v.id("households"),
		sourceId: v.optional(v.id("sources")),
		messageId: v.optional(v.id("messages")),
		ownerUserId: v.optional(v.id("users")),
		status: itemStatus,
		// Optional during the rollout so existing documents remain schema-valid.
		actionability: v.optional(actionabilityValidator),
		type: itemType,
		origin: itemOrigin,
		createdVia: v.optional(itemCreatedVia),
		// Which kid the item is about ("about whom", vs ownerUserId's "owned by
		// whom"). Optional during the rollout so existing documents remain
		// schema-valid. One kid per item in v1.
		kidId: v.optional(v.id("kids")),
		changeState: itemChangeState,
		needsReview: v.boolean(),
		title: v.string(),
		summary: v.optional(v.string()),
		location: v.optional(v.string()),
		evidenceText: v.optional(v.string()),
		// Optional because undated items do not have a primary date.
		primaryDateAt: v.optional(v.number()),
		// Optional because dismissed items are excluded from the visible-date index.
		visiblePrimaryDateAt: v.optional(v.number()),
		dueAt: v.optional(v.number()),
		startAt: v.optional(v.number()),
		endAt: v.optional(v.number()),
		allDay: v.optional(v.boolean()),
		confidenceScore: v.optional(v.number()),
		completedAt: v.optional(v.number()),
		// Recurring-series link: set only on materialized occurrences. The pair
		// (seriesId, occurrenceDate) is the idempotency key — a slot whose item
		// doc exists (whatever its status) is never regenerated.
		seriesId: v.optional(v.id("itemSeries")),
		// Local "YYYY-MM-DD" slot key within the series (household timezone).
		occurrenceDate: v.optional(v.string()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_householdId", ["householdId"])
		.index("by_householdId_and_status", ["householdId", "status"])
		.index("by_messageId", ["messageId"])
		.index("by_sourceId", ["sourceId"])
		.index("by_householdId_and_primaryDateAt", ["householdId", "primaryDateAt"])
		.index("by_householdId_and_visiblePrimaryDateAt", [
			"householdId",
			"visiblePrimaryDateAt",
		])
		.index("by_ownerUserId_and_dueAt", ["ownerUserId", "dueAt"])
		.index("by_householdId_and_dueAt", ["householdId", "dueAt"])
		.index("by_householdId_and_startAt", ["householdId", "startAt"])
		.index("by_householdId_and_ownerUserId", ["householdId", "ownerUserId"])
		.index("by_householdId_and_type", ["householdId", "type"])
		.index("by_householdId_and_status_and_dueAt", [
			"householdId",
			"status",
			"dueAt",
		])
		.index("by_householdId_and_ownerUserId_and_status_and_dueAt", [
			"householdId",
			"ownerUserId",
			"status",
			"dueAt",
		])
		.index("by_householdId_and_status_and_startAt", [
			"householdId",
			"status",
			"startAt",
		])
		.index("by_seriesId_and_occurrenceDate", ["seriesId", "occurrenceDate"])
		.searchIndex("search_title", {
			searchField: "title",
			filterFields: ["householdId"],
		}),

	// Recurring-series definitions. Occurrences are materialized as ordinary
	// `items` docs over a rolling horizon (RECURRENCE_HORIZON_DAYS) so every
	// existing read surface works unchanged. All rule fields are local
	// wall-clock dates in `timezone` — never epoch — so DST cannot shift days.
	itemSeries: defineTable({
		householdId: v.id("households"),
		createdByUserId: v.id("users"),
		// "ended": ran out (count/untilDate) or truncated by a this-and-future
		// edit. "deleted": removed with no occurrences left to keep.
		status: itemSeriesStatus,
		frequency: itemSeriesFrequency,
		// Every N days/weeks/months/years, 1..99.
		interval: v.number(),
		// 0=Sun..6=Sat; weekly only. Absent means the anchor date's weekday.
		byWeekdays: v.optional(v.array(v.number())),
		// IANA snapshot of household.timezone at series creation.
		timezone: v.string(),
		// Local "YYYY-MM-DD" of the first occurrence.
		anchorDate: v.string(),
		// End conditions (either, both, or neither).
		untilDate: v.optional(v.string()),
		count: v.optional(v.number()),
		// Timing template applied to each occurrence date.
		timingKind: itemSeriesTimingKind,
		allDay: v.boolean(),
		timeOfDayMinutes: v.optional(v.number()),
		durationMinutes: v.optional(v.number()),
		durationDays: v.optional(v.number()),
		// Item fields copied onto each materialized occurrence.
		template: v.object({
			actionability: actionabilityValidator,
			type: itemType,
			title: v.string(),
			summary: v.optional(v.string()),
			location: v.optional(v.string()),
			ownerUserId: v.optional(v.id("users")),
			kidId: v.optional(v.id("kids")),
			origin: itemOrigin,
			createdVia: v.optional(itemCreatedVia),
		}),
		// Materialization cursor: last local date fully materialized, and how
		// many occurrence slots have ever been generated (for `count`).
		materializedUntilDate: v.string(),
		generatedCount: v.number(),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_householdId", ["householdId"])
		.index("by_status_and_materializedUntilDate", [
			"status",
			"materializedUntilDate",
		]),

	itemEvents: defineTable({
		householdId: v.id("households"),
		itemId: v.id("items"),
		messageId: v.optional(v.id("messages")),
		actorUserId: v.optional(v.id("users")),
		eventType: itemEventType,
		summary: v.optional(v.string()),
		data: v.optional(v.record(v.string(), v.string())),
		createdAt: v.number(),
	})
		.index("by_householdId", ["householdId"])
		.index("by_itemId", ["itemId"])
		.index("by_messageId", ["messageId"]),

	invites: defineTable({
		householdId: v.id("households"),
		email: v.optional(v.string()),
		token: v.string(),
		role: householdMemberRole,
		status: inviteStatus,
		createdBy: v.id("users"),
		createdAt: v.number(),
		expiresAt: v.number(),
		acceptedAt: v.optional(v.number()),
		acceptedByUserId: v.optional(v.id("users")),
	})
		.index("by_token", ["token"])
		.index("by_householdId", ["householdId"])
		.index("by_householdId_and_status", ["householdId", "status"]),

	inviteHandoffs: defineTable({
		inviteId: v.id("invites"),
		handoffId: v.string(),
		createdAt: v.number(),
		expiresAt: v.number(),
	})
		.index("by_handoffId", ["handoffId"])
		.index("by_inviteId", ["inviteId"]),

	notificationPrefs: defineTable({
		householdId: v.id("households"),
		userId: v.id("users"),
		emailEnabled: v.boolean(),
		pushEnabled: v.boolean(),
		digestEnabled: v.boolean(),
		dueSoonEnabled: v.boolean(),
		ingestionReceiptEnabled: v.optional(v.boolean()),
		assignmentAlertEnabled: v.optional(v.boolean()),
		// Local hour (0-23, household timezone) when due reminders and the
		// weekly digest are sent. Absent means 8 AM.
		reminderHour: v.optional(v.number()),
		// Deprecated and unused, but still present on existing prod rows
		// (it was required until 2026-07-02). Remove only after
		// clearDeprecatedNotificationPrefFields has run in prod.
		changeSummaryEnabled: v.optional(v.boolean()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_householdId", ["householdId"])
		.index("by_userId", ["userId"])
		.index("by_householdId_and_userId", ["householdId", "userId"]),

	pushDevices: defineTable({
		userId: v.id("users"),
		token: v.string(),
		platform: pushDevicePlatform,
		deviceId: v.optional(v.string()),
		deviceName: v.optional(v.string()),
		appVersion: v.optional(v.string()),
		buildNumber: v.optional(v.string()),
		projectId: v.optional(v.string()),
		enabled: v.boolean(),
		disabledReason: v.optional(v.string()),
		lastRegisteredAt: v.number(),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_userId", ["userId"])
		.index("by_token", ["token"])
		.index("by_userId_and_enabled", ["userId", "enabled"]),

	notificationEvents: defineTable({
		type: notificationType,
		status: notificationStatus,
		idempotencyKey: v.string(),
		transactional: v.boolean(),
		// When set, suppress the email channel and deliver via push only.
		pushOnly: v.optional(v.boolean()),
		householdId: v.optional(v.id("households")),
		userId: v.optional(v.id("users")),
		actorUserId: v.optional(v.id("users")),
		itemId: v.optional(v.id("items")),
		messageId: v.optional(v.id("messages")),
		candidateId: v.optional(v.id("extractionCandidates")),
		inviteId: v.optional(v.id("invites")),
		metadata: notificationMetadata,
		coalesceUntil: v.optional(v.number()),
		canceledReason: v.optional(notificationCanceledReason),
		lastError: v.optional(v.string()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_idempotencyKey", ["idempotencyKey"])
		.index("by_status", ["status"])
		.index("by_status_and_coalesceUntil", ["status", "coalesceUntil"])
		.index("by_householdId", ["householdId"])
		.index("by_userId", ["userId"])
		.index("by_type_and_status", ["type", "status"]),

	notificationDeliveries: defineTable({
		notificationEventId: v.id("notificationEvents"),
		recipientUserId: v.optional(v.id("users")),
		recipientEmail: v.optional(v.string()),
		pushDeviceId: v.optional(v.id("pushDevices")),
		recipientPushToken: v.optional(v.string()),
		channel: notificationChannel,
		status: notificationDeliveryStatus,
		providerMessageId: v.optional(v.string()),
		attemptCount: v.number(),
		error: v.optional(v.string()),
		sentAt: v.optional(v.number()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_notificationEventId", ["notificationEventId"])
		.index("by_recipientUserId", ["recipientUserId"])
		.index("by_pushDeviceId", ["pushDeviceId"])
		.index("by_status", ["status"]),

	inboundEmailSkips: defineTable({
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		externalMessageId: v.string(),
		reason: inboundEmailSkipReason,
		fromAddress: v.optional(v.string()),
		replyToAddress: v.optional(v.string()),
		subject: v.optional(v.string()),
		receivedAt: v.number(),
		createdAt: v.number(),
	})
		.index("by_householdId", ["householdId"])
		.index("by_sourceId_and_externalMessageId", [
			"sourceId",
			"externalMessageId",
		]),
});
