import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, internalQuery } from "./_generated/server";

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
const attachmentMetadata = {
	providerAttachmentId: v.string(),
	filename: v.optional(v.string()),
	contentType: v.optional(v.string()),
	contentDisposition: v.optional(v.string()),
	contentId: v.optional(v.string()),
	byteSize: v.optional(v.number()),
} as const;

function shouldProcessStatus(
	status: Doc<"messageAttachmentExtractions">["status"],
): boolean {
	return status === "pending" || status === "processing";
}

export const getMessageForAttachmentProcessing = internalQuery({
	args: { messageId: v.id("messages") },
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) return null;
		return message;
	},
});

export const prepareAttachmentExtraction = internalMutation({
	args: {
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		messageId: v.id("messages"),
		...attachmentMetadata,
		status: attachmentExtractionStatus,
		skipReason: v.optional(attachmentExtractionSkipReason),
		preserveSkipped: v.optional(v.boolean()),
		nowTs: v.number(),
	},
	returns: v.object({
		attachmentExtractionId: v.id("messageAttachmentExtractions"),
		status: attachmentExtractionStatus,
		shouldProcess: v.boolean(),
	}),
	handler: async (ctx, args) => {
		const message = await ctx.db.get(args.messageId);
		if (!message) throw new ConvexError("Message not found");
		if (
			message.householdId !== args.householdId ||
			message.sourceId !== args.sourceId
		) {
			throw new ConvexError("Attachment extraction message mismatch");
		}

		const existing = await ctx.db
			.query("messageAttachmentExtractions")
			.withIndex("by_messageId_and_providerAttachmentId", (q) =>
				q
					.eq("messageId", args.messageId)
					.eq("providerAttachmentId", args.providerAttachmentId),
			)
			.unique();

		const patch = {
			householdId: args.householdId,
			sourceId: args.sourceId,
			messageId: args.messageId,
			providerAttachmentId: args.providerAttachmentId,
			filename: args.filename,
			contentType: args.contentType,
			contentDisposition: args.contentDisposition,
			contentId: args.contentId,
			byteSize: args.byteSize,
			updatedAt: args.nowTs,
		};

		if (existing) {
			if (existing.status === "completed" || existing.status === "capped") {
				await ctx.db.patch(existing._id, patch);
				const status =
					existing.status as Doc<"messageAttachmentExtractions">["status"];
				return {
					attachmentExtractionId: existing._id,
					status,
					shouldProcess: false,
				};
			}
			if (
				existing.status === "skipped" &&
				(args.preserveSkipped || args.status === "skipped")
			) {
				await ctx.db.patch(existing._id, {
					...patch,
					...(args.status === "skipped" ? { skipReason: args.skipReason } : {}),
				});
				const status =
					"skipped" as Doc<"messageAttachmentExtractions">["status"];
				return {
					attachmentExtractionId: existing._id,
					status,
					shouldProcess: false,
				};
			}
			await ctx.db.patch(existing._id, {
				...patch,
				status: args.status,
				skipReason: args.skipReason,
			});
			const status =
				args.status as Doc<"messageAttachmentExtractions">["status"];
			return {
				attachmentExtractionId: existing._id,
				status,
				shouldProcess: shouldProcessStatus(status),
			};
		}

		const status = args.status as Doc<"messageAttachmentExtractions">["status"];
		const attachmentExtractionId = await ctx.db.insert(
			"messageAttachmentExtractions",
			{
				...patch,
				status,
				skipReason: args.skipReason,
				createdAt: args.nowTs,
			},
		);
		return {
			attachmentExtractionId,
			status,
			shouldProcess: shouldProcessStatus(status),
		};
	},
});

export const markAttachmentExtractionProcessing = internalMutation({
	args: {
		attachmentExtractionId: v.id("messageAttachmentExtractions"),
		provider: v.string(),
		model: v.string(),
		inputHash: v.string(),
		nowTs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const extraction = await ctx.db.get(args.attachmentExtractionId);
		if (!extraction) throw new ConvexError("Attachment extraction not found");
		await ctx.db.patch(extraction._id, {
			status: "processing",
			provider: args.provider,
			model: args.model,
			inputHash: args.inputHash,
			startedAt: args.nowTs,
			updatedAt: args.nowTs,
		});
		return null;
	},
});

export const markAttachmentExtractionCapped = internalMutation({
	args: {
		attachmentExtractionId: v.id("messageAttachmentExtractions"),
		nowTs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const extraction = await ctx.db.get(args.attachmentExtractionId);
		if (!extraction) throw new ConvexError("Attachment extraction not found");
		await ctx.db.patch(extraction._id, {
			status: "capped",
			skipReason: "image_cap_exhausted",
			finishedAt: args.nowTs,
			updatedAt: args.nowTs,
		});
		return null;
	},
});

export const completeAttachmentExtraction = internalMutation({
	args: {
		attachmentExtractionId: v.id("messageAttachmentExtractions"),
		extractedText: v.optional(v.string()),
		summary: v.optional(v.string()),
		confidenceScore: v.optional(v.number()),
		finishedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const extraction = await ctx.db.get(args.attachmentExtractionId);
		if (!extraction) throw new ConvexError("Attachment extraction not found");
		await ctx.db.patch(extraction._id, {
			status: "completed",
			extractedText: args.extractedText,
			summary: args.summary,
			confidenceScore: args.confidenceScore,
			finishedAt: args.finishedAt,
			updatedAt: args.finishedAt,
		});
		return null;
	},
});

export const failAttachmentExtraction = internalMutation({
	args: {
		attachmentExtractionId: v.id("messageAttachmentExtractions"),
		errorMessage: v.string(),
		finishedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const extraction = await ctx.db.get(args.attachmentExtractionId);
		if (!extraction) throw new ConvexError("Attachment extraction not found");
		await ctx.db.patch(extraction._id, {
			status: "failed",
			skipReason: "provider_failed",
			errorMessage: args.errorMessage,
			finishedAt: args.finishedAt,
			updatedAt: args.finishedAt,
		});
		return null;
	},
});

export const listCompletedAttachmentTextBlocks = internalQuery({
	args: { messageId: v.id("messages") },
	returns: v.array(
		v.object({
			filename: v.optional(v.string()),
			contentType: v.optional(v.string()),
			extractedText: v.optional(v.string()),
			summary: v.optional(v.string()),
		}),
	),
	handler: async (ctx, args) => {
		const rows = await ctx.db
			.query("messageAttachmentExtractions")
			.withIndex("by_messageId", (q) => q.eq("messageId", args.messageId))
			.collect();
		return rows
			.filter(
				(row) =>
					row.status === "completed" &&
					(Boolean(row.extractedText?.trim()) || Boolean(row.summary?.trim())),
			)
			.map((row) => ({
				filename: row.filename,
				contentType: row.contentType,
				extractedText: row.extractedText,
				summary: row.summary,
			}));
	},
});
