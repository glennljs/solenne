import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { normalizeActionability } from "./actionability";

export async function listPendingReviewCandidatesByHousehold(
	ctx: QueryCtx,
	householdId: Id<"households">,
	limit: number,
) {
	return await ctx.db
		.query("extractionCandidates")
		.withIndex("by_householdId_and_status", (q) =>
			q.eq("householdId", householdId).eq("status", "pendingReview"),
		)
		.order("desc")
		.take(limit);
}

export async function getCandidateMessagesById(
	ctx: QueryCtx,
	candidates: Doc<"extractionCandidates">[],
) {
	const messagesById = new Map<Id<"messages">, Doc<"messages"> | null>();
	for (const candidate of candidates) {
		if (!messagesById.has(candidate.messageId)) {
			messagesById.set(
				candidate.messageId,
				await ctx.db.get(candidate.messageId),
			);
		}
	}
	return messagesById;
}

export function serializeReviewCandidateForApp(
	candidate: Doc<"extractionCandidates">,
	message: Doc<"messages"> | null,
) {
	return {
		...candidate,
		actionability: normalizeActionability(candidate.actionability),
		message: message
			? {
					_id: message._id,
					subject: message.subject,
					fromName: message.fromName,
					fromAddress: message.fromAddress,
					receivedAt: message.receivedAt,
					snippet: message.snippet,
				}
			: null,
	};
}

export function serializeReviewCandidateForTool(
	candidate: Doc<"extractionCandidates">,
	message: Doc<"messages"> | null,
) {
	return {
		_id: candidate._id,
		messageId: candidate.messageId,
		title: candidate.title,
		summary: candidate.summary,
		location: candidate.location,
		type: candidate.itemType,
		actionability: normalizeActionability(candidate.actionability),
		requiresReview: candidate.requiresReview,
		confidenceScore: candidate.confidenceScore,
		dueAt: candidate.dueAt,
		startAt: candidate.startAt,
		endAt: candidate.endAt,
		allDay: candidate.allDay,
		message: message
			? {
					subject: message.subject,
					fromName: message.fromName,
					fromAddress: message.fromAddress,
					receivedAt: message.receivedAt,
					snippet: message.snippet,
				}
			: null,
	};
}
