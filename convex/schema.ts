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
const sourceKind = v.union(
	v.literal("forwardingEmail"),
	v.literal("gmail"),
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
const gmailAccountStatus = v.union(
	v.literal("active"),
	v.literal("paused"),
	v.literal("reauthRequired"),
	v.literal("error"),
);
const gmailSyncRunType = v.union(
	v.literal("initialSync"),
	v.literal("historySync"),
	v.literal("watchRenewal"),
	v.literal("recovery"),
	v.literal("disconnect"),
);
const gmailSyncRunStatus = v.union(
	v.literal("running"),
	v.literal("completed"),
	v.literal("failed"),
);
const messageStatus = v.union(
	v.literal("received"),
	v.literal("processed"),
	v.literal("needsReview"),
	v.literal("archived"),
	v.literal("error"),
);
const extractionRunStatus = v.union(
	v.literal("running"),
	v.literal("completed"),
	v.literal("failed"),
);
const extractionCandidateStatus = v.union(
	v.literal("pendingReview"),
	v.literal("promoted"),
	v.literal("dismissed"),
);
const itemStatus = v.union(
	v.literal("new"),
	v.literal("active"),
	v.literal("waiting"),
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
const itemChangeState = v.union(
	v.literal("none"),
	v.literal("updated"),
	v.literal("superseded"),
);
const itemEventType = v.union(
	v.literal("created"),
	v.literal("extracted"),
	v.literal("edited"),
	v.literal("assigned"),
	v.literal("statusChanged"),
	v.literal("dueDateChanged"),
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
		timezone: v.optional(v.string()),
		defaultHouseholdId: v.optional(v.id("households")),
		forwardingFilterOnboardingStatus: v.optional(
			forwardingFilterOnboardingStatus,
		),
		forwardingFilterOnboardingCompletedAt: v.optional(v.number()),
		onboardingCompletedAt: v.optional(v.number()),
		lastSeenAt: v.optional(v.number()),
		createdAt: v.optional(v.number()),
		updatedAt: v.optional(v.number()),
	})
		.index("email", ["email"])
		.index("phone", ["phone"])
		.index("by_tokenIdentifier", ["tokenIdentifier"]),

	...authOnlyTables,

	waitlist: defineTable({
		email: v.string(),
		submittedAt: v.number(),
		hookVariant: v.optional(v.string()),
	}).index("by_email", ["email"]),

	households: defineTable({
		name: v.string(),
		createdBy: v.id("users"),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_createdBy", ["createdBy"]),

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

	sources: defineTable({
		householdId: v.id("households"),
		createdBy: v.id("users"),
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

	gmailAccounts: defineTable({
		sourceId: v.id("sources"),
		householdId: v.id("households"),
		connectedByUserId: v.id("users"),
		googleEmail: v.string(),
		encryptedRefreshToken: v.string(),
		refreshTokenIv: v.string(),
		ingestionMode: sourceIngestionMode,
		ingestionLabelId: v.optional(v.string()),
		historyId: v.optional(v.string()),
		watchExpirationAt: v.optional(v.number()),
		status: gmailAccountStatus,
		lastNotificationAt: v.optional(v.number()),
		lastSyncAttemptAt: v.optional(v.number()),
		lastSuccessfulSyncAt: v.optional(v.number()),
		initialBackfillCompletedAt: v.optional(v.number()),
		lastError: v.optional(v.string()),
		lastErrorAt: v.optional(v.number()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_sourceId", ["sourceId"])
		.index("by_googleEmail", ["googleEmail"])
		.index("by_status", ["status"])
		.index("by_status_and_watchExpirationAt", ["status", "watchExpirationAt"]),

	gmailOAuthStates: defineTable({
		stateHash: v.string(),
		householdId: v.id("households"),
		userId: v.id("users"),
		redirectTo: v.optional(v.string()),
		expiresAt: v.number(),
		createdAt: v.number(),
	})
		.index("by_stateHash", ["stateHash"])
		.index("by_householdId", ["householdId"])
		.index("by_userId", ["userId"])
		.index("by_expiresAt", ["expiresAt"]),

	gmailNotificationReceipts: defineTable({
		deliveryId: v.string(),
		sourceId: v.id("sources"),
		historyId: v.string(),
		receivedAt: v.number(),
	})
		.index("by_deliveryId", ["deliveryId"])
		.index("by_sourceId", ["sourceId"]),

	gmailSyncRuns: defineTable({
		sourceId: v.id("sources"),
		runType: gmailSyncRunType,
		trigger: v.string(),
		status: gmailSyncRunStatus,
		errorMessage: v.optional(v.string()),
		startedAt: v.number(),
		finishedAt: v.optional(v.number()),
	})
		.index("by_sourceId", ["sourceId"])
		.index("by_sourceId_and_startedAt", ["sourceId", "startedAt"]),

	messageExtractionRuns: defineTable({
		messageId: v.id("messages"),
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		provider: v.string(),
		model: v.string(),
		promptVersion: v.string(),
		inputHash: v.string(),
		status: extractionRunStatus,
		errorMessage: v.optional(v.string()),
		startedAt: v.number(),
		finishedAt: v.optional(v.number()),
		candidateCount: v.number(),
	})
		.index("by_messageId", ["messageId"])
		.index("by_householdId", ["householdId"]),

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
	})
		.index("by_householdId", ["householdId"])
		.index("by_householdId_and_status", ["householdId", "status"])
		.index("by_sourceId", ["sourceId"])
		.index("by_sourceId_and_receivedAt", ["sourceId", "receivedAt"])
		.index("by_sourceId_and_externalThreadId", ["sourceId", "externalThreadId"])
		.index("by_sourceId_and_externalMessageId", [
			"sourceId",
			"externalMessageId",
		]),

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
		sourceFingerprint: v.string(),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_messageId", ["messageId"])
		.index("by_runId", ["runId"])
		.index("by_householdId_and_status", ["householdId", "status"]),

	extractionFlags: defineTable({
		householdId: v.id("households"),
		candidateId: v.id("extractionCandidates"),
		category: v.optional(v.string()),
		comment: v.optional(v.string()),
		createdAt: v.number(),
	})
		.index("by_candidateId", ["candidateId"])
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
		changeState: itemChangeState,
		needsReview: v.boolean(),
		title: v.string(),
		summary: v.optional(v.string()),
		location: v.optional(v.string()),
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
		.index("by_householdId_and_status_and_dueAt", [
			"householdId",
			"status",
			"dueAt",
		])
		.index("by_householdId_and_status_and_startAt", [
			"householdId",
			"status",
			"startAt",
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
		changeSummaryEnabled: v.boolean(),
		quietHoursStart: v.optional(v.string()),
		quietHoursEnd: v.optional(v.string()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_householdId", ["householdId"])
		.index("by_userId", ["userId"])
		.index("by_householdId_and_userId", ["householdId", "userId"]),
});
