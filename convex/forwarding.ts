import {
	WITHHELD_MAX_PER_HOUSEHOLD,
	WITHHELD_RETENTION_DAYS,
} from "@solenne/constants";
import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import {
	env,
	internalMutation,
	internalQuery,
	query,
} from "./_generated/server";
import { safeRecordBillingMetricEventForMutation } from "./billing_metrics";
import { requireHouseholdMemberForQuery } from "./lib/helpers";

const sourceStatus = v.union(
	v.literal("active"),
	v.literal("paused"),
	v.literal("error"),
);
const sourceKind = v.union(
	v.literal("forwardingEmail"),
	v.literal("outlook"),
	v.literal("manual"),
);
const sourceIngestionMode = v.union(
	v.literal("inbox"),
	v.literal("label"),
	v.literal("mailbox"),
);
const attachmentDescriptor = v.object({
	providerAttachmentId: v.string(),
	filename: v.optional(v.string()),
	contentType: v.optional(v.string()),
	contentDisposition: v.optional(v.string()),
	contentId: v.optional(v.string()),
});
const forwardingSourceValidator = v.object({
	_id: v.id("sources"),
	_creationTime: v.number(),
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
});
const forwardingInboxView = v.object({
	status: v.union(v.literal("active"), v.literal("error")),
	sourceId: v.id("sources"),
	forwardingAddress: v.string(),
	lastReceivedAt: v.optional(v.number()),
	lastError: v.optional(v.string()),
	lastErrorAt: v.optional(v.number()),
});

export const FORWARDING_SOURCE_KIND = "forwardingEmail" as const;
export const FORWARDING_SOURCE_LABEL = "Forwarding Email";
const MAX_ALIAS_SLUG_LENGTH = 24;
const MAX_FORWARDING_ADDRESS_ATTEMPTS = 10;

// Read-only households can accumulate stored-but-unprocessed ("withheld") emails
// indefinitely if they never subscribe. We bound the storage so we don't retain
// arbitrary inbound content for non-paying accounts (privacy + cost + abuse of a
// free alias): the most-recent WITHHELD_MAX_PER_HOUSEHOLD per household are kept,
// and a daily cron prunes by age (WITHHELD_RETENTION_DAYS, see
// pruneExpiredWithheldEmails). Both values live in @solenne/constants so the UI
// copy that quotes the retention window stays in sync.
//
// Withheld messages never reach extraction, so they have no attachment blobs or
// extraction runs to clean up — deleting the row is sufficient.
async function enforceWithheldRetentionCap(
	ctx: MutationCtx,
	householdId: Doc<"households">["_id"],
): Promise<void> {
	const withheld = await ctx.db
		.query("messages")
		.withIndex("by_householdId_and_status", (q) =>
			q.eq("householdId", householdId).eq("status", "withheld"),
		)
		.collect();
	if (withheld.length <= WITHHELD_MAX_PER_HOUSEHOLD) return;
	// The index returns ascending by _creationTime, so the oldest are first.
	const excess = withheld.slice(
		0,
		withheld.length - WITHHELD_MAX_PER_HOUSEHOLD,
	);
	for (const message of excess) {
		await ctx.db.delete(message._id);
	}
}

function normalizeSlug(value: string): string {
	const normalized = value
		.normalize("NFKD")
		.toLowerCase()
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.replace(/-{2,}/g, "-");
	const bounded = (normalized || "household")
		.slice(0, MAX_ALIAS_SLUG_LENGTH)
		.replace(/-+$/g, "");
	return bounded || "household";
}

function randomSuffix(length = 6): string {
	let suffix = "";
	while (suffix.length < length) {
		suffix += Math.random().toString(36).slice(2);
	}
	return suffix.slice(0, length);
}

function getInboundEmailDomain(): string {
	return env.INBOUND_EMAIL_DOMAIN ?? "inbox.solenne.life";
}

export function generateForwardingAddress(householdName: string): string {
	const slug = normalizeSlug(householdName);
	return `${slug}-${randomSuffix()}@${getInboundEmailDomain()}`;
}

export async function ensureForwardingSourceForHousehold(
	ctx: MutationCtx,
	args: {
		householdId: Doc<"households">["_id"];
		householdName: string;
	},
): Promise<{
	sourceId: Doc<"sources">["_id"];
	forwardingAddress?: string;
	created: boolean;
}> {
	const [existingSource] = await ctx.db
		.query("sources")
		.withIndex("by_householdId_and_kind", (q) =>
			q.eq("householdId", args.householdId).eq("kind", FORWARDING_SOURCE_KIND),
		)
		.take(1);
	if (existingSource?.forwardingAddress) {
		const now = Date.now();
		if (existingSource.status !== "active") {
			await ctx.db.patch(existingSource._id, {
				status: "active",
				updatedAt: now,
			});
		}
		await safeRecordBillingMetricEventForMutation(ctx, {
			householdId: args.householdId,
			name: "forwarding_activated",
			source: "convex",
			idempotencyKey: `forwarding_activated:${args.householdId}`,
			createdAt: existingSource.createdAt ?? now,
		});
		return {
			sourceId: existingSource._id,
			forwardingAddress: existingSource.forwardingAddress,
			created: false,
		};
	}

	const now = Date.now();
	for (
		let attempt = 0;
		attempt < MAX_FORWARDING_ADDRESS_ATTEMPTS;
		attempt += 1
	) {
		const forwardingAddress = generateForwardingAddress(args.householdName);
		const [sourceWithAddress] = await ctx.db
			.query("sources")
			.withIndex("by_kind_and_forwardingAddress", (q) =>
				q
					.eq("kind", FORWARDING_SOURCE_KIND)
					.eq("forwardingAddress", forwardingAddress),
			)
			.take(1);
		if (sourceWithAddress) continue;

		if (existingSource) {
			await ctx.db.patch(existingSource._id, {
				status: "active",
				label: existingSource.label ?? FORWARDING_SOURCE_LABEL,
				connectionEmail: forwardingAddress,
				forwardingAddress,
				updatedAt: now,
			});
			await safeRecordBillingMetricEventForMutation(ctx, {
				householdId: args.householdId,
				name: "forwarding_activated",
				source: "convex",
				idempotencyKey: `forwarding_activated:${args.householdId}`,
				createdAt: now,
			});
			return {
				sourceId: existingSource._id,
				forwardingAddress,
				created: true,
			};
		}

		const sourceId = await ctx.db.insert("sources", {
			householdId: args.householdId,
			kind: FORWARDING_SOURCE_KIND,
			status: "active",
			label: FORWARDING_SOURCE_LABEL,
			connectionEmail: forwardingAddress,
			forwardingAddress,
			createdAt: now,
			updatedAt: now,
		});
		await safeRecordBillingMetricEventForMutation(ctx, {
			householdId: args.householdId,
			name: "forwarding_activated",
			source: "convex",
			idempotencyKey: `forwarding_activated:${args.householdId}`,
			createdAt: now,
		});
		return {
			sourceId,
			forwardingAddress,
			created: true,
		};
	}

	throw new ConvexError("Failed to generate a forwarding inbox address");
}

export const getCurrentHouseholdForwardingInbox = query({
	args: { householdId: v.id("households") },
	returns: v.union(v.null(), forwardingInboxView),
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return null;
		const [source] = await ctx.db
			.query("sources")
			.withIndex("by_householdId_and_kind", (q) =>
				q
					.eq("householdId", args.householdId)
					.eq("kind", FORWARDING_SOURCE_KIND),
			)
			.take(1);
		if (!source?.forwardingAddress) {
			return null;
		}
		// The forwarding address is always shown once it exists — including for
		// read-only households that skipped the trial. Inbound mail is gated
		// separately (see resend_actions `canIngestEmail`), and the inbox surfaces
		// a read-only banner explaining processing is paused until they subscribe.

		const status: "active" | "error" =
			source.status === "active" ? "active" : "error";
		return {
			status,
			sourceId: source._id,
			forwardingAddress: source.forwardingAddress,
			lastReceivedAt: source.lastReceivedAt,
			lastError: source.lastError,
			lastErrorAt: source.lastErrorAt,
		};
	},
});

export const getSourceByForwardingAddress = internalQuery({
	args: { forwardingAddress: v.string() },
	returns: v.union(forwardingSourceValidator, v.null()),
	handler: async (ctx, args) => {
		const [source] = await ctx.db
			.query("sources")
			.withIndex("by_kind_and_forwardingAddress", (q) =>
				q
					.eq("kind", FORWARDING_SOURCE_KIND)
					.eq("forwardingAddress", args.forwardingAddress),
			)
			.take(1);
		return source ?? null;
	},
});

export const getSourceById = internalQuery({
	args: { sourceId: v.id("sources") },
	returns: v.union(forwardingSourceValidator, v.null()),
	handler: async (ctx, args) => {
		const source = await ctx.db.get(args.sourceId);
		return source ?? null;
	},
});

export const patchForwardingSourceState = internalMutation({
	args: {
		sourceId: v.id("sources"),
		status: v.optional(sourceStatus),
		lastReceivedAt: v.optional(v.number()),
		lastError: v.optional(v.string()),
		lastErrorAt: v.optional(v.number()),
		nowTs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const source = await ctx.db.get(args.sourceId);
		if (!source) throw new ConvexError("Source not found");
		if (source.kind !== FORWARDING_SOURCE_KIND) {
			throw new ConvexError("Source is not a forwarding inbox");
		}

		const patch: Partial<Doc<"sources">> = {
			updatedAt: args.nowTs,
		};
		if (args.status !== undefined) patch.status = args.status;
		if (args.lastReceivedAt !== undefined)
			patch.lastReceivedAt = args.lastReceivedAt;
		if (args.lastError !== undefined) patch.lastError = args.lastError;
		if (args.lastErrorAt !== undefined) patch.lastErrorAt = args.lastErrorAt;

		await ctx.db.patch(source._id, patch);
		return null;
	},
});

export const upsertForwardedMessage = internalMutation({
	args: {
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		subject: v.optional(v.string()),
		fromName: v.optional(v.string()),
		fromAddress: v.optional(v.string()),
		replyToAddress: v.optional(v.string()),
		toAddresses: v.optional(v.array(v.string())),
		ccAddresses: v.optional(v.array(v.string())),
		externalMessageId: v.string(),
		externalThreadId: v.optional(v.string()),
		snippet: v.optional(v.string()),
		normalizedText: v.optional(v.string()),
		normalizedHtml: v.optional(v.string()),
		contentTruncated: v.boolean(),
		hasAttachments: v.boolean(),
		attachmentCount: v.number(),
		attachmentDescriptors: v.array(attachmentDescriptor),
		sentAt: v.optional(v.number()),
		sentAtOffsetMinutes: v.optional(v.number()),
		receivedAt: v.number(),
		receivedAtOffsetMinutes: v.optional(v.number()),
		processedAt: v.optional(v.number()),
		// When true, the household is in read-only mode: persist the body but mark
		// it "withheld" so the inbound handler skips extraction. Defaults to a
		// normal "received" message that flows into processing.
		withheld: v.optional(v.boolean()),
		previewExtraction: v.optional(v.boolean()),
	},
	returns: v.id("messages"),
	handler: async (ctx, args) => {
		const source = await ctx.db.get(args.sourceId);
		if (!source) throw new ConvexError("Source not found");
		if (source.kind !== FORWARDING_SOURCE_KIND) {
			throw new ConvexError("Source is not a forwarding inbox");
		}
		if (source.householdId !== args.householdId) {
			throw new ConvexError(
				"Source does not belong to the specified household",
			);
		}

		const messageStatus = args.withheld ? "withheld" : "received";
		const attachmentDescriptors = args.attachmentDescriptors.slice(0, 25);
		const existing = await ctx.db
			.query("messages")
			.withIndex("by_sourceId_and_externalMessageId", (q) =>
				q
					.eq("sourceId", args.sourceId)
					.eq("externalMessageId", args.externalMessageId),
			)
			.unique();

		const record: Partial<Doc<"messages">> = {
			householdId: args.householdId,
			sourceId: args.sourceId,
			status: messageStatus,
			subject: args.subject,
			fromName: args.fromName,
			fromAddress: args.fromAddress,
			replyToAddress: args.replyToAddress,
			toAddresses: args.toAddresses,
			ccAddresses: args.ccAddresses,
			externalMessageId: args.externalMessageId,
			externalThreadId: args.externalThreadId,
			snippet: args.snippet,
			normalizedText: args.normalizedText,
			normalizedHtml: args.normalizedHtml,
			contentTruncated: args.contentTruncated,
			attachmentDescriptors,
			hasAttachments: args.hasAttachments,
			attachmentCount: args.attachmentCount,
			sentAt: args.sentAt,
			sentAtOffsetMinutes: args.sentAtOffsetMinutes,
			receivedAt: args.receivedAt,
			receivedAtOffsetMinutes: args.receivedAtOffsetMinutes,
			processedAt: args.processedAt,
			...(args.previewExtraction ? { previewExtraction: true } : {}),
		};

		if (existing) {
			await ctx.db.patch(existing._id, record);
			if (args.previewExtraction) {
				await ctx.db.patch(args.householdId, {
					previewExtractionMessageId: existing._id,
				});
			}
			return existing._id;
		}

		const messageId = await ctx.db.insert("messages", {
			householdId: args.householdId,
			sourceId: args.sourceId,
			status: messageStatus,
			subject: args.subject,
			fromName: args.fromName,
			fromAddress: args.fromAddress,
			replyToAddress: args.replyToAddress,
			toAddresses: args.toAddresses,
			ccAddresses: args.ccAddresses,
			externalMessageId: args.externalMessageId,
			externalThreadId: args.externalThreadId,
			snippet: args.snippet,
			normalizedText: args.normalizedText,
			normalizedHtml: args.normalizedHtml,
			contentTruncated: args.contentTruncated,
			attachmentDescriptors,
			hasAttachments: args.hasAttachments,
			attachmentCount: args.attachmentCount,
			sentAt: args.sentAt,
			sentAtOffsetMinutes: args.sentAtOffsetMinutes,
			receivedAt: args.receivedAt,
			receivedAtOffsetMinutes: args.receivedAtOffsetMinutes,
			processedAt: args.processedAt,
			...(args.previewExtraction ? { previewExtraction: true } : {}),
		});
		if (args.previewExtraction) {
			await ctx.db.patch(args.householdId, {
				previewExtractionMessageId: messageId,
			});
		}
		await safeRecordBillingMetricEventForMutation(ctx, {
			householdId: args.householdId,
			name: "first_email_received",
			source: "convex",
			idempotencyKey: `first_email_received:${args.householdId}`,
			createdAt: args.receivedAt,
			metadata: {
				hasAttachments: args.hasAttachments,
				attachmentCount: args.attachmentCount,
			},
		});
		if (args.withheld) {
			// Preserve the funnel signal previously emitted by the drop path
			// (recordInboundEmailSkip): an inbound email arrived while the
			// household was unpaid. It's now stored rather than discarded.
			await safeRecordBillingMetricEventForMutation(ctx, {
				householdId: args.householdId,
				name: "unpaid_inbound_skipped",
				source: "convex",
				idempotencyKey: `unpaid_inbound_skipped:${args.sourceId}:${args.externalMessageId}`,
				createdAt: args.receivedAt,
				metadata: { subjectPresent: Boolean(args.subject) },
			});
			await enforceWithheldRetentionCap(ctx, args.householdId);
		}
		return messageId;
	},
});

export const recordInboundEmailSkip = internalMutation({
	args: {
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		externalMessageId: v.string(),
		reason: v.union(v.literal("solenne_sender"), v.literal("billing_blocked")),
		fromAddress: v.optional(v.string()),
		replyToAddress: v.optional(v.string()),
		subject: v.optional(v.string()),
		receivedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("inboundEmailSkips")
			.withIndex("by_sourceId_and_externalMessageId", (q) =>
				q
					.eq("sourceId", args.sourceId)
					.eq("externalMessageId", args.externalMessageId),
			)
			.unique();
		const record = {
			householdId: args.householdId,
			sourceId: args.sourceId,
			externalMessageId: args.externalMessageId,
			reason: args.reason,
			fromAddress: args.fromAddress,
			replyToAddress: args.replyToAddress,
			subject: args.subject,
			receivedAt: args.receivedAt,
			createdAt: Date.now(),
		};
		if (existing) {
			await ctx.db.patch(existing._id, record);
			if (args.reason === "billing_blocked") {
				await safeRecordBillingMetricEventForMutation(ctx, {
					householdId: args.householdId,
					name: "unpaid_inbound_skipped",
					source: "convex",
					idempotencyKey: `unpaid_inbound_skipped:${args.sourceId}:${args.externalMessageId}`,
					createdAt: record.createdAt,
					metadata: { subjectPresent: Boolean(args.subject) },
				});
			}
			return null;
		}
		await ctx.db.insert("inboundEmailSkips", record);
		if (args.reason === "billing_blocked") {
			await safeRecordBillingMetricEventForMutation(ctx, {
				householdId: args.householdId,
				name: "unpaid_inbound_skipped",
				source: "convex",
				idempotencyKey: `unpaid_inbound_skipped:${args.sourceId}:${args.externalMessageId}`,
				createdAt: record.createdAt,
				metadata: { subjectPresent: Boolean(args.subject) },
			});
		}
		return null;
	},
});

// Daily TTL prune for withheld (stored-but-unprocessed) emails. The per-insert
// cap (enforceWithheldRetentionCap) bounds count; this bounds age. Withheld
// volume per household is already small, so a single-pass sweep is sufficient at
// launch scale — revisit with pagination if household count grows large.
export const pruneExpiredWithheldEmails = internalMutation({
	args: {},
	returns: v.object({ deleted: v.number() }),
	handler: async (ctx) => {
		const cutoff = Date.now() - WITHHELD_RETENTION_DAYS * 24 * 60 * 60 * 1000;
		let deleted = 0;
		const households = await ctx.db.query("households").collect();
		for (const household of households) {
			const withheld = await ctx.db
				.query("messages")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", household._id).eq("status", "withheld"),
				)
				.collect();
			for (const message of withheld) {
				if (message.receivedAt < cutoff) {
					await ctx.db.delete(message._id);
					deleted += 1;
				}
			}
		}
		return { deleted };
	},
});
